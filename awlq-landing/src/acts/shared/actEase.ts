import { CustomEase } from "gsap/CustomEase";
import { gsap } from "../../smooth-scroll";

export function actEase(node: Element) {
  gsap.registerPlugin(CustomEase);
  const points = getComputedStyle(node)
    .getPropertyValue("--ease")
    .trim()
    .replace(/^cubic-bezier\((.+)\)$/, "$1");
  return CustomEase.create("cloud-town", points);
}
