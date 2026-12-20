import gsap from 'gsap';
import {
  CustomEase,
  DrawSVGPlugin,
  Flip,
  MotionPathPlugin,
  ScrambleTextPlugin,
  ScrollTrigger,
  SplitText,
} from 'gsap/all';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(
  ScrollTrigger,
  SplitText,
  DrawSVGPlugin,
  MotionPathPlugin,
  CustomEase,
  Flip,
  ScrambleTextPlugin,
  useGSAP
);

CustomEase.create('entrance', '0.2,0,0,1');
CustomEase.create('glide', '0.25,1,0.5,1');
CustomEase.create('text', '0.16,1,0.3,1');
CustomEase.create('wipe', '0.77,0,0.175,1');
CustomEase.create('rule', '0.85,0,0.15,1');
CustomEase.create('cardRise', '0.22,1,0.36,1');

export const EXIT_EASE = 'power2.in';

export function exitDuration(entranceSeconds: number): number {
  return entranceSeconds * 0.7;
}

export {
  gsap,
  ScrollTrigger,
  SplitText,
  DrawSVGPlugin,
  MotionPathPlugin,
  CustomEase,
  Flip,
  ScrambleTextPlugin,
  useGSAP,
};
