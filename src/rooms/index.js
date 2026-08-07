// Room registry. Rooms are plain data (see the room contract in
// entities/player.js) plus scene-owned fields: checkpoints, crushers,
// triggers, murals, and exits naming the adjacent room per screen edge.
// The game scene deep-clones a room on entry, so definitions stay pristine.

import { gym } from './gym.js';
import { gallery, DEEP } from './gallery.js';
import { office } from './office.js';
import { redroom } from './redroom.js';
import { hub } from './hub.js';
import { lobby } from './lobby.js';

export const ROOMS = { hub, lobby, gym, gallery, office, redroom };
export const START_ROOM = 'hub';
export { DEEP };
