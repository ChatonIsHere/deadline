/** A runner's vehicles are at /vehicles and a crew's are at /garage. Either word works for both, and goes to the right one. */
const VEHICLE_PAGE = /^\/(runners|crews)\/([^/?#]+)\/(?:garage|vehicles?)(?=$|[?#])/;

/** An address on the board, with a vehicles page's put right. Anything else comes back as it was. */
export const vehiclePath = (path: string) => path.replace(VEHICLE_PAGE, (_, kind: string, id: string) => `/${kind}/${id}/${kind === 'runners' ? 'vehicles' : 'garage'}`);
