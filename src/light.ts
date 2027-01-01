// The light of a place: the sun, everything bright around, and deep in the sea a lamp beside the camera.
import {
  BackSide,
  Color,
  CustomToneMapping,
  DirectionalLight,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderChunk,
  ShaderMaterial,
  SphereGeometry,
  SpotLight,
  Vector3,
  Vector4,
  type Camera,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';

export interface Light {
  /** Where the sun stands, in degrees: its height, and its side. 0 is ahead of the animal, 90 to its left. */
  height: number;
  side: number;
  /** How bright the sun is, and its color. */
  sun: number;
  color: string;
  /** How bright the sky is, and the colors that it and the ground throw onto everything. */
  sky: number;
  above: string;
  below: string;
  /** How bright the lamp beside the camera is. Deep in the sea only a lamp shows colors, as in every film from down there. */
  lamp?: number;
  /** How strong the net of light is that waves throw onto everything in shallow water. Its picture is net.webp. */
  net?: number;
}

// The same film look as the pictures on mesozoiclabs.com: AgX with a little more contrast.
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment
  .replace('color = log2( color );', 'color = 1.236 * log2(color) + .245;')
  .replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    `vec3 CustomToneMapping(vec3 color) {
    color = AgXToneMapping(color);
    return clamp(mix(vec3(dot(color, vec3(.2126, .7152, .0722))), color, 1.075), 0., 1.);
  }`,
  );
export const filmLook = CustomToneMapping;

export const toSun = ({height, side}: Light) =>
  new Vector3().setFromSphericalCoords(1, Math.PI / 2 - (height * Math.PI) / 180, Math.PI / 2 + (side * Math.PI) / 180);

/** The part of the shadow map around the animal: where its middle lies in the map, and how many times as wide and as high the whole map is. */
export const mapMiddle = {value: new Vector4(0.5, 0.5, 1, 1)};

export function makeLight(renderer: WebGLRenderer, scene: Scene, shadow = 2048) {
  const sun = new DirectionalLight(),
    lamp = new SpotLight('#fff1dc', 0, 0, 0.42, 1, 1),
    maker = new PMREMGenerator(renderer);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadow, shadow);
  scene.add(sun, sun.target, lamp, lamp.target);
  let way = new Vector3(0, 1, 0),
    reach = 10,
    lampLight = 0;
  let mirrored: WebGLRenderTarget | null = null;
  const aside = new Vector3();

  /** The surroundings as a mirror sees them. */
  function surround(light: Light) {
    const around = new Scene(),
      ball = new Mesh(
        new SphereGeometry(10, 32, 16),
        new ShaderMaterial({
          side: BackSide,
          uniforms: {
            above: {value: new Color(light.above)},
            below: {value: new Color(light.below)},
            sun: {value: way},
            warm: {value: new Color(light.color)},
          },
          vertexShader:
            'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `varying vec3 way; uniform vec3 above, below, sun, warm;
void main() {
  vec3 d = normalize(way); float s = max(dot(d, sun), 0.);
  vec3 sky = above * mix(1.25, .8, smoothstep(0., .7, d.y)) + warm * (1.2 * pow(s, 4.) + 5. * pow(s, 60.));
  gl_FragColor = vec4(mix(below, sky, smoothstep(-.06, .05, d.y)), 1.);
}`,
        }),
      );
    around.add(ball);
    mirrored?.dispose();
    mirrored = maker.fromScene(around, 0.02);
    scene.environment = mirrored.texture;
    scene.environmentIntensity = light.sky;
    ball.geometry.dispose();
    ball.material.dispose();
  }

  return {
    sun,
    set(light: Light) {
      way = toSun(light);
      sun.color.set(light.color);
      sun.intensity = light.sun;
      sun.shadow.intensity = light.lamp ? 0.7 : 1; // Water scatters light into the shade.
      lampLight = light.lamp ?? 0;
      lamp.visible = lampLight > 0;
      surround(light);
    },
    /** Shadows fall this many metres around the middle. The fewer, the sharper they are. */
    cover(metres: number) {
      reach = metres;
      sun.shadow.normalBias = 0.0022 * reach;
      sun.shadow.bias = -0.0002;
      sun.shadow.radius = 2.5;
    },
    /**
     * Comes before every picture. The shadow map lies around the middle of the animal. It also reaches to the robot, which may be far ahead or far behind.
     * The lamp shines at the spot that the camera looks at. `free` is the way from the camera to the animal.
     */
    follow({middle, spot, free}: {middle: Vector3; spot: Vector3; free: number}, camera: Camera, robot?: Vector3) {
      sun.target.position.copy(middle);
      sun.position.copy(way).multiplyScalar(45).add(middle);
      // So far to the right and up it stands, seen from the sun, and it takes less than a metre to all sides. From 30 m on, one hardly sees its shadow.
      const {x, y, z} = aside.subVectors(robot ?? middle, middle).clampLength(0, 30),
        level = Math.hypot(way.x, way.z) || 1,
        room = robot ? 1 : 0;
      const across = (x * way.z - z * way.x) / level,
        over = y * level - (way.y * (x * way.x + z * way.z)) / level;
      const left = Math.min(-reach, across - room),
        right = Math.max(reach, across + room),
        bottom = Math.min(-reach, over - room),
        top = Math.max(reach, over + room);
      Object.assign(sun.shadow.camera, {left, right, bottom, top, near: 1, far: 90}).updateProjectionMatrix();
      mapMiddle.value.set(
        left / (left - right),
        bottom / (bottom - top),
        (right - left) / (2 * reach),
        (top - bottom) / (2 * reach),
      );
      if (!lamp.visible) return;
      // It is held above the camera and to its side, so that every form has a shaded half.
      lamp.target.position.copy(spot);
      lamp.position
        .copy(camera.position)
        .addScaledVector(aside.setFromMatrixColumn(camera.matrixWorld, 0), 0.62 * free)
        .addScaledVector(aside.setFromMatrixColumn(camera.matrixWorld, 1), 0.68 * free);
      lamp.intensity = lampLight * lamp.position.distanceTo(spot); // As bright on the animal from every distance.
    },
  };
}
