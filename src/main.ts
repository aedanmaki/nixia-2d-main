// This is the entry point for your game.
import * as Nixia from '@nixia/2d';

import { MainLevel } from './levels/MainLevel';

const mainLevel = new MainLevel();

const app = new Nixia.Application();
app.setDefaultLevel(mainLevel);
app.start();