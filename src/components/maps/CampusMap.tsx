import { GoogleMap, InfoWindowF, MarkerF, useJsApiLoader } from '@react-google-maps/api'
import { AlertTriangle, Crosshair, ListFilter, Lock, RefreshCcw, Save, Search } from 'lucide-react'
import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { WESTERN_CAMPUS_CENTER, WESTERN_CAMPUS_DEFAULT_ZOOM } from '../../data/locations'
import {
  ISSUE_TYPES,
  calculateEtaMinutes,
  formatRelativeTime,
  formatStatus,
  severityColor,
  type CampusLocation,
  type MapFilters,
  type Report,
} from '../../types'
import { PriorityChip, SeverityBadge, StatusBadge } from '../Badges'

const containerStyle = { width: '100%', height: '100%' }

function markerColor(reports: Report[]): string {
  if (!reports.length) return '#94a3b8'
  if (reports.every((report) => report.status === 'Resolved')) return '#1f8f67'
  return severityColor(Math.max(...reports.map((report) => report.severity)))
}

function sortReports(reports: Report[], sortBy: 'priority' | 'newest') {
  return reports.slice().sort((left, right) => {
    if (sortBy === 'newest') {
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
    }
    return right.priorityScore - left.priorityScore
  })
}

function fitToLocations(map: google.maps.Map, locations: CampusLocation[]) {
  if (!locations.length) {
    map.setCenter(WESTERN_CAMPUS_CENTER)
    map.setZoom(WESTERN_CAMPUS_DEFAULT_ZOOM)
    return
  }

  if (locations.length === 1) {
    map.panTo({ lat: locations[0].lat, lng: locations[0].lng })
    map.setZoom(17)
    return
  }

  const bounds = new google.maps.LatLngBounds()
  locations.forEach((location) => bounds.extend({ lat: location.lat, lng: location.lng }))
  map.fitBounds(bounds, { top: 80, right: 80, bottom: 80, left: 80 })

  google.maps.event.addListenerOnce(map, 'idle', () => {
    const zoom = map.getZoom() ?? WESTERN_CAMPUS_DEFAULT_ZOOM
    if (zoom > 16) map.setZoom(16)
    if (zoom < 14) map.setZoom(14)
  })
}

function MissingKeyCard() {
  return (
    <div className="rounded-[2rem] border border-amber-200 bg-amber-50 p-6 text-sm text-slate-700">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Google Maps API key required</h2>
          <p className="mt-2 leading-7">
            Add `.env` with `VITE_GOOGLE_MAPS_API_KEY=your_key_here`, then restart the dev server.
            Search, map clicks, and editor actions stay disabled until the key is available.
          </p>
          <div className="mt-4 rounded-2xl border border-amber-200 bg-white px-4 py-3 font-mono text-xs">
            VITE_GOOGLE_MAPS_API_KEY=your_google_maps_javascript_api_key_here
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CampusMap() {
  const {
    preferences,
    reports,
    locations,
    dispatchReport,
    completeReport,
    saveLocationCoords,
    resetLocationCoords,
    setMapFilters,
    setMapViewMode,
  } = useApp()
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'western-google-maps',
    googleMapsApiKey: apiKey ?? '',
  })
  const mapRef = useRef<google.maps.Map | null>(null)
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null)
  const [editorLocationId, setEditorLocationId] = useState<string | null>(locations[0]?.id ?? null)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [reportSort, setReportSort] = useState<'priority' | 'newest'>('priority')
  const [pendingCoords, setPendingCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [clickedCoords, setClickedCoords] = useState<{ lat: number; lng: number } | null>(null)
  const deferredSearch = useDeferredValue(searchTerm)

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      if (preferences.mapFilters.issueType !== 'All' && report.issueType !== preferences.mapFilters.issueType) return false
      if (preferences.mapFilters.status !== 'All' && report.status !== preferences.mapFilters.status) return false
      if (preferences.mapFilters.severity !== 'All' && report.severity !== preferences.mapFilters.severity) return false
      return true
    })
  }, [preferences.mapFilters, reports])

  const reportsByLocation = useMemo(() => {
    return filteredReports.reduce<Record<string, Report[]>>((groups, report) => {
      if (!groups[report.locationId]) groups[report.locationId] = []
      groups[report.locationId].push(report)
      return groups
    }, {})
  }, [filteredReports])

  const markerLocations = useMemo(
    () => locations.filter((location) => (reportsByLocation[location.id]?.length ?? 0) > 0),
    [locations, reportsByLocation],
  )

  const selectedLocation = locations.find((location) => location.id === selectedLocationId) ?? null
  const selectedReports = useMemo(
    () => (selectedLocationId ? sortReports(reportsByLocation[selectedLocationId] ?? [], reportSort) : []),
    [reportSort, reportsByLocation, selectedLocationId],
  )

  const searchResults = useMemo(() => {
    if (!deferredSearch.trim()) return []
    const query = deferredSearch.trim().toLowerCase()
    return locations
      .filter((location) =>
        [location.name, location.category, location.description ?? '']
          .join(' ')
          .toLowerCase()
          .includes(query),
      )
      .slice(0, 7)
  }, [deferredSearch, locations])

  useEffect(() => {
    if (!mapRef.current || !isLoaded) return
    fitToLocations(mapRef.current, markerLocations.length ? markerLocations : locations)
  }, [isLoaded, locations, markerLocations])

  const disabledMap = !apiKey || Boolean(loadError)
  const inEditorMode = preferences.isOpsMode && preferences.mapViewMode === 'editor'
  const selectedEditorLocation = locations.find((location) => location.id === editorLocationId) ?? null
  const layoutClassName = inEditorMode
    ? 'grid gap-6 xl:grid-cols-[minmax(17rem,0.9fr)_minmax(0,1.95fr)_minmax(19rem,0.82fr)]'
    : 'grid gap-6 xl:grid-cols-[minmax(0,2.1fr)_minmax(19rem,0.82fr)]'

  function chooseLocation(locationId: string) {
    const location = locations.find((item) => item.id === locationId)
    if (!location) return
    startTransition(() => {
      setSelectedLocationId(locationId)
      setSearchTerm(location.name)
      setSearchOpen(false)
    })
    if (mapRef.current) {
      mapRef.current.panTo({ lat: location.lat, lng: location.lng })
      mapRef.current.setZoom(17)
    }
  }

  function onMapClick(event: google.maps.MapMouseEvent) {
    if (!inEditorMode || !selectedEditorLocation) return
    const lat = event.latLng?.lat()
    const lng = event.latLng?.lng()
    if (lat === undefined || lng === undefined) return
    const coords = { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
    setPendingCoords(coords)
    setClickedCoords(coords)
  }

  function saveCoords() {
    if (!selectedEditorLocation || !pendingCoords) return
    saveLocationCoords(selectedEditorLocation.id, pendingCoords.lat, pendingCoords.lng)
    setPendingCoords(null)
  }

  function resetCoords() {
    if (!selectedEditorLocation) return
    resetLocationCoords(selectedEditorLocation.id)
    setPendingCoords(null)
    setClickedCoords(null)
  }

  return (
    <div className="space-y-5">
      <div className="rounded-[2rem] border border-white/60 bg-white p-5 shadow-[0_30px_90px_rgba(26,18,44,0.08)]">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-western-purple/60">Accurate Campus Routing</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-slate-950">Western Campus Map</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          Google Maps keeps each campus hotspot pinned to the right building while queue, dispatch,
          completion, and robot status stay synchronized.
        </p>
      </div>

      <div className={layoutClassName}>
        {inEditorMode && (
          <aside className="rounded-[2rem] border border-white/60 bg-white p-5 shadow-[0_24px_70px_rgba(26,18,44,0.08)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-western-purple/60">Edit Locations</p>
                <h2 className="mt-2 font-display text-xl font-bold text-slate-950">Coordinate Editor</h2>
              </div>
              <button
                type="button"
                onClick={() => setMapViewMode('standard')}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Exit editor
              </button>
            </div>

            <div className="mt-5 max-h-[30rem] space-y-2 overflow-y-auto pr-1">
              {locations.map((location) => {
                const active = editorLocationId === location.id
                return (
                  <button
                    key={location.id}
                    type="button"
                    onClick={() => {
                      setEditorLocationId(location.id)
                      setSelectedLocationId(location.id)
                      setPendingCoords(null)
                    }}
                    className={`w-full rounded-3xl border px-4 py-3 text-left transition ${
                      active
                        ? 'border-western-purple bg-[rgba(79,38,131,0.08)]'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">{location.name}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">{location.category}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                    </p>
                  </button>
                )
              })}
            </div>

            <div className="mt-5 grid gap-3">
              <button
                type="button"
                onClick={saveCoords}
                disabled={!pendingCoords || !selectedEditorLocation}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-western-purple px-4 py-3 text-sm font-semibold text-white transition hover:bg-western-purple-mid disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                Save location coords
              </button>
              <button
                type="button"
                onClick={resetCoords}
                disabled={!selectedEditorLocation}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCcw className="h-4 w-4" />
                Reset to defaults
              </button>
            </div>
          </aside>
        )}

        <section className="rounded-[2rem] border border-white/60 bg-white p-5 shadow-[0_24px_70px_rgba(26,18,44,0.08)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                disabled={disabledMap}
                onChange={(event) => {
                  setSearchTerm(event.target.value)
                  setSearchOpen(true)
                }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search location"
                className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-700 outline-none transition focus:border-western-purple focus:ring-4 focus:ring-[rgba(79,38,131,0.1)] disabled:cursor-not-allowed disabled:bg-slate-100"
              />

              {searchOpen && searchResults.length > 0 && !disabledMap && (
                <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-20 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
                  {searchResults.map((location) => (
                    <button
                      key={location.id}
                      type="button"
                      onClick={() => chooseLocation(location.id)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{location.name}</p>
                        <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">{location.category}</p>
                      </div>
                      <Search className="h-4 w-4 text-western-purple" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[19rem]">
              <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                <span className="mb-2 flex items-center gap-2">
                  <ListFilter className="h-4 w-4" />
                  Issue type
                </span>
                <select
                  value={preferences.mapFilters.issueType}
                  disabled={disabledMap}
                  onChange={(event) =>
                    setMapFilters({
                      ...preferences.mapFilters,
                      issueType: event.target.value as MapFilters['issueType'],
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none"
                >
                  <option value="All">All</option>
                  {ISSUE_TYPES.map((issueType) => (
                    <option key={issueType} value={issueType}>
                      {issueType}
                    </option>
                  ))}
                </select>
              </label>

              <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                <span className="mb-2 flex items-center gap-2">Severity</span>
                <select
                  value={preferences.mapFilters.severity}
                  disabled={disabledMap}
                  onChange={(event) =>
                    setMapFilters({
                      ...preferences.mapFilters,
                      severity: event.target.value === 'All' ? 'All' : Number(event.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none"
                >
                  <option value="All">All</option>
                  {[1, 2, 3, 4, 5].map((severity) => (
                    <option key={severity} value={severity}>
                      Severity {severity}
                    </option>
                  ))}
                </select>
              </label>

              <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                <span className="mb-2 flex items-center gap-2">Status</span>
                <select
                  value={preferences.mapFilters.status}
                  disabled={disabledMap}
                  onChange={(event) =>
                    setMapFilters({
                      ...preferences.mapFilters,
                      status: event.target.value as MapFilters['status'],
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-slate-700 outline-none"
                >
                  <option value="All">All</option>
                  <option value="New">New</option>
                  <option value="Triaged">Triaged</option>
                  <option value="InProgress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </label>
            </div>
          </div>

          {preferences.isOpsMode && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setMapViewMode(inEditorMode ? 'standard' : 'editor')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  inEditorMode
                    ? 'bg-western-purple text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {inEditorMode ? <Crosshair className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                {inEditorMode ? 'Editing coordinates' : 'Edit Locations'}
              </button>
              <p className="text-sm text-slate-500">
                Edit mode is visible only in Ops View and saves coordinates to localStorage.
              </p>
            </div>
          )}

          <div className="mt-5 overflow-hidden rounded-[2rem] border border-slate-200">
            {!apiKey ? (
              <div className="p-5">
                <MissingKeyCard />
              </div>
            ) : loadError ? (
              <div className="p-5">
                <div className="rounded-[2rem] border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                  Google Maps failed to load. Verify the API key, enabled APIs, and referrer rules.
                </div>
              </div>
            ) : isLoaded ? (
              <div className="relative h-[28rem] xl:h-[32rem] 2xl:h-[34rem]">
                <GoogleMap
                  mapContainerStyle={containerStyle}
                  center={WESTERN_CAMPUS_CENTER}
                  zoom={WESTERN_CAMPUS_DEFAULT_ZOOM}
                  onLoad={(map) => {
                    mapRef.current = map
                    fitToLocations(map, markerLocations.length ? markerLocations : locations)
                  }}
                  onClick={onMapClick}
                  options={{
                    mapTypeControl: true,
                    streetViewControl: false,
                    fullscreenControl: false,
                    clickableIcons: false,
                    mapTypeId: google.maps.MapTypeId.HYBRID,
                  }}
                >
                  {markerLocations.map((location) => {
                    const locationReports = reportsByLocation[location.id] ?? []
                    const count = locationReports.length
                    return (
                      <MarkerF
                        key={location.id}
                        position={{ lat: location.lat, lng: location.lng }}
                        onClick={() => setSelectedLocationId(location.id)}
                        icon={{
                          path: google.maps.SymbolPath.CIRCLE,
                          scale: Math.max(12, 10 + count * 1.6),
                          fillColor: markerColor(locationReports),
                          fillOpacity: 0.92,
                          strokeColor: '#ffffff',
                          strokeWeight: selectedLocationId === location.id ? 4 : 2,
                        }}
                        label={{
                          text: String(count),
                          color: '#ffffff',
                          fontWeight: '700',
                        }}
                      />
                    )
                  })}

                  {selectedLocation && (
                    <InfoWindowF
                      position={{ lat: selectedLocation.lat, lng: selectedLocation.lng }}
                      onCloseClick={() => setSelectedLocationId(null)}
                    >
                      <div className="min-w-[12rem]">
                        <p className="text-sm font-semibold text-slate-900">{selectedLocation.name}</p>
                        <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-500">
                          {(reportsByLocation[selectedLocation.id]?.length ?? 0)} matching reports
                        </p>
                        {selectedLocation.description && (
                          <p className="mt-2 text-xs leading-5 text-slate-600">{selectedLocation.description}</p>
                        )}
                      </div>
                    </InfoWindowF>
                  )}
                </GoogleMap>

                {inEditorMode && (
                  <div className="pointer-events-none absolute right-4 top-4 rounded-3xl border border-slate-200 bg-white/95 px-4 py-3 shadow-lg">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Clicked lat/lng</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {clickedCoords
                        ? `${clickedCoords.lat.toFixed(6)}, ${clickedCoords.lng.toFixed(6)}`
                        : 'Click the map to capture coordinates'}
                    </p>
                    {selectedEditorLocation && (
                      <p className="mt-1 text-xs text-slate-500">Target: {selectedEditorLocation.name}</p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-[28rem] xl:h-[32rem] 2xl:h-[34rem] items-center justify-center bg-slate-50">
                <div className="rounded-3xl border border-slate-200 bg-white px-6 py-4 text-sm text-slate-600 shadow-sm">
                  Loading Google Maps...
                </div>
              </div>
            )}
          </div>

          <p className="mt-4 text-right text-xs uppercase tracking-[0.18em] text-slate-500">Map data © Google</p>
        </section>

        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <div className="rounded-[2rem] border border-white/60 bg-white p-5 shadow-[0_24px_70px_rgba(26,18,44,0.08)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-western-purple/60">Location detail</p>
                <h2 className="mt-2 font-display text-[1.65rem] font-bold leading-tight text-slate-950">
                  {selectedLocation?.name ?? 'Select a hotspot'}
                </h2>
              </div>
              <select
                value={reportSort}
                onChange={(event) => setReportSort(event.target.value as 'priority' | 'newest')}
                className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none"
              >
                <option value="priority">Sort by priority</option>
                <option value="newest">Sort by newest</option>
              </select>
            </div>

            {selectedLocation ? (
              <>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {selectedLocation.description ?? 'Campus hotspot on the Western route network.'}
                </p>
                <div className="mt-4 max-h-[17rem] space-y-4 overflow-y-auto pr-1 xl:max-h-[15rem] 2xl:max-h-[17rem]">
                  {selectedReports.length > 0 ? (
                    selectedReports.map((report) => {
                      const etaPreview =
                        report.status === 'InProgress'
                          ? report.etaMinutes
                          : calculateEtaMinutes(report.issueType, report.severity)

                      return (
                        <article key={report.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{report.issueType}</p>
                              <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-400">
                                {formatRelativeTime(report.createdAt)}
                              </p>
                            </div>
                            <PriorityChip score={report.priorityScore} />
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <StatusBadge status={report.status} />
                            <SeverityBadge severity={report.severity} />
                          </div>
                          <p className="mt-3 text-sm leading-6 text-slate-600">{report.description}</p>
                          <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
                            <span>{report.status === 'Resolved' ? 'Completed' : `ETA ${etaPreview} min`}</span>
                            <span>{formatStatus(report.status)}</span>
                          </div>
                          {report.status !== 'Resolved' && (
                            <button
                              type="button"
                              onClick={() =>
                                report.status === 'InProgress'
                                  ? completeReport(report.id)
                                  : dispatchReport(report.id)
                              }
                              className={`mt-4 w-full rounded-2xl px-4 py-3 text-sm font-semibold text-white transition ${
                                report.status === 'InProgress'
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : 'bg-western-purple hover:bg-western-purple-mid'
                              }`}
                            >
                              {report.status === 'InProgress' ? 'Mark Completed' : 'Dispatch best robot'}
                            </button>
                          )}
                        </article>
                      )
                    })
                  ) : (
                    <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">
                      No reports match the current filters at this location.
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="mt-4 rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm leading-6 text-slate-500">
                Click a marker or use search to open a location. The side panel stays in sync with the
                same report state used by the dashboard and robot cards.
              </div>
            )}
          </div>

          <div className="rounded-[2rem] border border-white/60 bg-white p-4 shadow-[0_24px_70px_rgba(26,18,44,0.08)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-western-purple/60">Current filters</p>
            <div className="mt-3 space-y-2 text-sm text-slate-600">
              <div className="flex items-center justify-between">
                <span>Issue type</span>
                <span className="font-semibold text-slate-900">{preferences.mapFilters.issueType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Severity</span>
                <span className="font-semibold text-slate-900">
                  {preferences.mapFilters.severity === 'All' ? 'All' : `Severity ${preferences.mapFilters.severity}`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Status</span>
                <span className="font-semibold text-slate-900">
                  {preferences.mapFilters.status === 'All'
                    ? 'All'
                    : formatStatus(preferences.mapFilters.status)}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
