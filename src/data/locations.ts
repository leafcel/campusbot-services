import type { CampusLocation, LocationOverrides } from '../types'

export const WESTERN_CAMPUS_CENTER = {
  lat: 43.0089,
  lng: -81.2746,
}

export const WESTERN_CAMPUS_DEFAULT_ZOOM = 15

// Core academic buildings are pinned to tighter building-centroid coordinates so
// live report markers land on top of the structure instead of nearby walkways.
export const DEFAULT_CAMPUS_LOCATIONS: CampusLocation[] = [
  {
    id: 'ucc',
    name: 'University Community Centre',
    lat: 43.008777,
    lng: -81.276184,
    category: 'building',
    description: 'Student hub with heavy south entrance traffic.',
  },
  {
    id: 'weldon-library',
    name: 'Weldon Library',
    lat: 43.008005,
    lng: -81.275503,
    category: 'building',
    description: 'Primary library frontage and adjacent walkway.',
  },
  {
    id: 'alumni-hall',
    name: 'Alumni Hall',
    lat: 43.006153,
    lng: -81.274778,
    category: 'building',
    description: 'High event traffic and central pedestrian flow.',
  },
  {
    id: 'thames-hall',
    name: 'Thames Hall',
    lat: 43.007252,
    lng: -81.274789,
    category: 'building',
    description: 'West side academic walkway pinch point.',
  },
  {
    id: 'middlesex-college',
    name: 'Middlesex College',
    lat: 43.010308,
    lng: -81.274275,
    category: 'building',
    description: 'Main doors and bike approach often collect slush.',
  },
  {
    id: 'somerville-house',
    name: 'Somerville House',
    lat: 43.007965,
    lng: -81.274369,
    category: 'building',
    description: 'Busy cut-through between core campus buildings.',
  },
  {
    id: 'university-college',
    name: 'University College',
    lat: 43.009224,
    lng: -81.273468,
    category: 'building',
    description: 'Historic central academic landmark.',
  },
  {
    id: 'natural-sciences-centre',
    name: 'Natural Sciences Centre',
    lat: 43.010651,
    lng: -81.272983,
    category: 'building',
    description: 'East corridor route near science classrooms and labs.',
  },
  {
    id: 'social-science-centre',
    name: 'Social Science Centre',
    lat: 43.009677,
    lng: -81.275053,
    category: 'building',
    description: 'Central academic zone entrance and loop road edge.',
  },
  {
    id: 'spencer-engineering',
    name: 'Spencer Engineering Building',
    lat: 43.005708,
    lng: -81.275962,
    category: 'building',
    description: 'South-west engineering node with stairs and ramp access.',
  },
  {
    id: 'western-science-centre',
    name: 'Western Science Centre',
    lat: 43.0103,
    lng: -81.271089,
    category: 'building',
    description: 'Walkway between engineering and science buildings.',
  },
  {
    id: 'physics-astronomy',
    name: 'Physics and Astronomy Building',
    lat: 43.009827,
    lng: -81.272628,
    category: 'building',
    description: 'Lower east path with frequent freeze-thaw patches.',
  },
  {
    id: 'medical-sciences',
    name: 'Medical Sciences Building',
    lat: 43.010308,
    lng: -81.274275,
    category: 'building',
    description: 'Health sciences approach from central campus.',
  },
  {
    id: 'dental-sciences',
    name: 'Dental Sciences Building',
    lat: 43.011275,
    lng: -81.274298,
    category: 'building',
    description: 'Shared entrance zone for dental and health sciences routes.',
  },
  {
    id: 'thompson-rec',
    name: 'Thompson Recreation Centre',
    lat: 43.004506,
    lng: -81.27538,
    category: 'building',
    description: 'Athletics path and recreation entrances.',
  },
  {
    id: 'td-stadium',
    name: 'TD Stadium',
    lat: 43.000727,
    lng: -81.273956,
    category: 'building',
    description: 'South-west stadium path and service approach.',
  },
  {
    id: 'saugeen-hall',
    name: 'Saugeen-Maitland Hall',
    lat: 43.011419,
    lng: -81.278786,
    category: 'residence',
    description: 'North residence zone with heavy student traffic.',
  },
  {
    id: 'delaware-hall',
    name: 'Delaware Hall',
    lat: 43.010612,
    lng: -81.277524,
    category: 'residence',
    description: 'Residence frontage and north loop crossing.',
  },
  {
    id: 'ontario-hall',
    name: 'Ontario Hall',
    lat: 43.010999,
    lng: -81.279319,
    category: 'residence',
    description: 'Residence approach and curb cut on the west edge of campus.',
  },
  {
    id: 'perth-hall',
    name: 'Perth Hall',
    lat: 43.011934,
    lng: -81.277952,
    category: 'residence',
    description: 'Residence path close to north bus circulation.',
  },
  {
    id: 'huron-college',
    name: 'Huron University College',
    lat: 43.00889,
    lng: -81.27975,
    category: 'building',
    description: 'Affiliated college approach from the western edge.',
  },
  {
    id: 'brescia-college',
    name: 'Brescia University College',
    lat: 43.01253,
    lng: -81.28119,
    category: 'building',
    description: 'West edge entrance and upper residence access.',
  },
  {
    id: 'kings-college',
    name: "King's University College",
    lat: 43.004657,
    lng: -81.267903,
    category: 'building',
    description: 'Affiliated college south-east entrance route.',
  },
  {
    id: 'western-sarnia-crossing',
    name: 'Western Road and Sarnia Road Crossing',
    lat: 43.013782,
    lng: -81.274762,
    category: 'crossing',
    description: 'Primary north pedestrian crossing into main campus.',
  },
  {
    id: 'richmond-gates',
    name: 'Richmond Street Main Gates',
    lat: 43.00818,
    lng: -81.26282,
    category: 'entrance',
    description: 'East edge vehicular and pedestrian campus gateway.',
  },
  {
    id: 'springett-gate',
    name: 'Springett Drive Entrance',
    lat: 43.011361,
    lng: -81.266695,
    category: 'entrance',
    description: 'North-east entrance near the engineering precinct.',
  },
  {
    id: 'perth-loop-bus-stop',
    name: 'Perth Drive South Loop Bus Stop',
    lat: 43.011978,
    lng: -81.277621,
    category: 'bus-stop',
    description: 'Transit stop where windrows often block boarding.',
  },
  {
    id: 'medway-parking',
    name: 'Medway Parking Lot',
    lat: 43.01208,
    lng: -81.267262,
    category: 'parking',
    description: 'North-east parking access and pedestrian connection.',
  },
  {
    id: 'support-services-yard',
    name: 'Facilities Support Services Yard',
    lat: 43.00661,
    lng: -81.27665,
    category: 'other',
    description: 'Ops staging area and equipment dispatch point.',
  },
]

export function mergeCampusLocations(locationOverrides: LocationOverrides): CampusLocation[] {
  return DEFAULT_CAMPUS_LOCATIONS.map((location) => {
    const override = locationOverrides[location.id]
    return override ? { ...location, ...override } : location
  })
}

export function getLocationById(
  locationId: string,
  locationOverrides: LocationOverrides = {},
): CampusLocation | undefined {
  const base = DEFAULT_CAMPUS_LOCATIONS.find((location) => location.id === locationId)
  if (!base) return undefined
  const override = locationOverrides[locationId]
  return override ? { ...base, ...override } : base
}
