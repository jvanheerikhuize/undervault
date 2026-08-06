// Room registry. Rooms are plain data (see the room contract in
// entities/player.js) plus scene-owned fields: checkpoints, crushers,
// triggers, murals, and exits naming the adjacent room per screen edge.
// The game scene deep-clones a room on entry, so definitions stay pristine.

import { gym } from './gym.js';
import { gallery, DEEP } from './gallery.js';

export const ROOMS = { gym, gallery };
export const START_ROOM = 'gym';
export { DEEP };
