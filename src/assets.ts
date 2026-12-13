// Asset URLs bundled by Vite. Only the processed sprites and textures are included, not assets/raw.
const sprites = import.meta.glob('../assets/sprites/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const rig = import.meta.glob('../assets/sprites/rig/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const textures = import.meta.glob('../assets/textures/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const keyOf = (path: string) => path.split('/').pop()!.replace(/\.(png|jpg)$/, '');

export const assetUrls: Record<string, string> = Object.fromEntries(
  [
    ...Object.entries(sprites).map(([p, url]) => [keyOf(p), url]),
    ...Object.entries(textures).map(([p, url]) => [keyOf(p), url]),
    ...Object.entries(rig).map(([p, url]) => ['rig_' + keyOf(p), url]),
  ],
);
