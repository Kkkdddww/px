import { REGIONS } from "./regions.data";

export { REGIONS };

export const SIDO = Object.keys(REGIONS);
export const regionKey = (sido: string, sigungu: string) => `${sido} ${sigungu}`;
export const isRegion = (sido: string, sigungu: string) => !!REGIONS[sido]?.some(([n]) => n === sigungu);
