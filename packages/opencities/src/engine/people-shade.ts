import * as THREE from "three";
import { shadowFragment, shadowVertex } from "./people-shaders.ts";

/** The head's middle above its joint, for the first spot of `CASTS`, in meters. */
export const CROWN = 0.09;
/** The sheet that the shadow of someone is drawn on. `shadowVertex` lays it on the ground, away from the sun. */
export const sheetFor = <G extends THREE.BufferGeometry>(shape: G) => shape.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1], 3)).setIndex([0, 1, 2, 0, 2, 3]) as G;
/** The paint of a shadow on the ground, for people unless other shaders are given. `uniforms` are the city's own, and for people `uPeople` with a row for each of them. */
export const shadePaint = (defines: Record<string, unknown>, uniforms: Record<string, THREE.IUniform>, [vertexShader, fragmentShader] = [shadowVertex, shadowFragment]) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, defines, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
