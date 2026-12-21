import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

/**
 * Copy scene videos into the project's durable assets folder and normalize
 * recipe.json to those paths. Generated chapters keep the resource name only.
 */
export function installVideos({ dir, planned, doc }) {
  const videos = [];
  planned.scenes.forEach((scene, index) => {
    if (!scene.params?.src) return;
    const source = String(scene.params.src);
    if (source.startsWith('pexels:') || /^https?:/i.test(source)) {
      throw new Error(`场景 ${index + 1} 的视频尚未本地化；请先运行 tt assets fetch，或把 params.src 改为本地文件`);
    }
    const absolute = path.isAbsolute(source) ? source : path.join(dir, source);
    if (!existsSync(absolute)) throw new Error(`视频素材不存在：${source}`);

    const name = `footage-${String(index + 1).padStart(2, '0')}`;
    const ext = path.extname(absolute) || '.mp4';
    const relative = `assets/video/${name}${ext}`;
    const destination = path.join(dir, relative);
    mkdirSync(path.dirname(destination), { recursive: true });
    if (path.resolve(absolute) !== path.resolve(destination)) copyFileSync(absolute, destination);

    videos.push({
      name,
      relative,
      sourceStart: Math.max(0, Number(scene.params.start) || 0),
    });
    scene.params.src = name;
    if (doc?.scenes?.[index]?.params) doc.scenes[index].params.src = relative;
  });
  return videos;
}
