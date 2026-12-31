/** Invented people for the six screens, with the photos of the pretend server. */
import { previewOrigin } from '@/preview/address';

export const pic = (id: string) => `${previewOrigin()}/__pretend/uploads/gallery/images/${id}.jpg`;
/** Width over height of each photo, so a wall of photos stands still while they arrive. */
export const SHAPE: Record<string, number> = { '2074911': 0.665, '32005355': 0.667, '6450169': 1.5, '29713178': 1.5, '36405505': 0.68, '19643238': 1.5, '31775411': 0.667, '20447732': 0.667, '19579986': 1.5, '27060723': 1.5, '34060932': 0.714, '34521459': 0.667, '41165884': 0.667, '30049859': 1.25, '28792978': 0.667, '31733150': 0.667, '32268384': 0.78, '11544207': 0.667, '20419257': 0.767, '20359964': 1.5 };
export const ALBUM = ['2074911', '36405505', '6450169', '32005355', '29713178', '41165884', '19643238', '31775411', '30049859', '20447732', '34521459', '27060723', '32268384', '20419257', '20359964', '11544207'];
