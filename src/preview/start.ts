import { isPreview } from './address';
import { guard } from './guard';
import { addPeople } from './people';

if (isPreview) { guard(); addPeople(); }
