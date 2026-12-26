import assert from "node:assert/strict";
import {
  BackSide,
  DoubleSide,
  Triangle,
  Vector3,
} from "../../node_modules/three/build/three.module.js";

// A shared edge (including a small rounding error) is fine. For two convex
// triangles, a separating line, if present, follows an edge of either one.
function hasSeparatingEdge(a, b) {
  return a.some(([x, y], i) => {
    const [endX, endY] = a[(i + 1) % 3];
    const cross = ([px, py]) => (endX - x) * (py - y) - (endY - y) * (px - x);
    const inward = Math.sign(cross(a[(i + 2) % 3]));
    return b.every((point) => inward * cross(point) < 1e-5);
  });
}

function checkPlane(key, faces) {
  faces.sort((a, b) => a.left - b.left);
  for (const [i, a] of faces.entries()) {
    for (let j = i + 1; j < faces.length; j++) {
      const b = faces[j];
      if (b.left >= a.right - 0.0002) break;
      if (a.material === b.material) continue;
      const bottom = Math.max(a.bottom, b.bottom);
      const width = Math.min(a.right, b.right) - b.left;
      const height = Math.min(a.top, b.top) - bottom;
      // Ignore sub-millimetre slivers and tiny decorative details.
      if (height < 0.0002 || width * height < 0.0005) continue;
      if (
        hasSeparatingEdge(a.points, b.points) ||
        hasSeparatingEdge(b.points, a.points)
      )
        continue;
      const describe = ({ name, material }) =>
        name +
        " " +
        (material.name ||
          (material.color
            ? "#" + material.color.getHexString()
            : material.type));
      assert.fail(
        `Coplanar surfaces at ${key}: ${describe(a)} and ${describe(b)}. Projected bounds start at ${b.left.toFixed(3)},${bottom.toFixed(3)}.`,
      );
    }
  }
}

// Static, axis-aligned triangles in the current pose only. This catches the
// common wall/trim and cloth/light-plane conflicts, including transparent
// meshes. It does not simulate shader displacement, animation or visibility,
// or inspect skins, instances, wireframes, multi-material or oblique faces.
export function checkCoplanarSurfaces(roots) {
  const planes = new Map();
  const triangle = new Triangle();
  const vertices = [triangle.a, triangle.b, triangle.c];
  const normal = new Vector3();
  let checked = 0;
  for (const [name, root] of Object.entries(roots)) {
    root.updateMatrixWorld(true);
    root.traverse((mesh) => {
      if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.isInstancedMesh) return;
      const { geometry, material, matrixWorld } = mesh;
      const {
        index,
        attributes: { position },
      } = geometry;
      if (!position || Array.isArray(material) || material.wireframe) return;
      const count = index?.count ?? position.count;
      for (let i = 0; i < count; i += 3) {
        for (const [j, point] of vertices.entries()) {
          point
            .fromBufferAttribute(position, index ? index.getX(i + j) : i + j)
            .applyMatrix4(matrixWorld);
        }
        if (triangle.getArea() < 0.001) continue;
        triangle.getNormal(normal);
        const axis = [0, 1, 2].find(
          (k) => Math.abs(normal.getComponent(k)) > 0.9999999,
        );
        if (axis === undefined) continue;
        const coord = triangle.a.getComponent(axis);
        if (
          vertices.some((p) => Math.abs(p.getComponent(axis) - coord) > 0.00002)
        )
          continue;

        // Group by depth at 0.1 mm resolution and by visible side. Adjacent
        // boxes often have coincident faces looking in opposite directions.
        const points = vertices.map((p) => [
          p.getComponent((axis + 1) % 3),
          p.getComponent((axis + 2) % 3),
        ]);
        const xs = points.map((p) => p[0]),
          ys = points.map((p) => p[1]);
        const face = {
          name,
          material,
          points,
          left: Math.min(...xs),
          right: Math.max(...xs),
          bottom: Math.min(...ys),
          top: Math.max(...ys),
        };
        const front = Math.sign(normal.getComponent(axis));
        const sides =
          material.side === DoubleSide
            ? [1, -1]
            : [material.side === BackSide ? -front : front];
        for (const side of sides) {
          const key = `${"xyz"[axis]}=${Math.round(coord * 1e4) / 1e4} (side ${side})`;
          if (!planes.has(key)) planes.set(key, []);
          planes.get(key).push(face);
        }
        checked++;
      }
    });
  }
  for (const [key, faces] of planes) checkPlane(key, faces);
  return checked;
}
