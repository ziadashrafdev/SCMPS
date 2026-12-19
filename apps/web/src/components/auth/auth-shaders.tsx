import { Heatmap, Shader } from "shaders/react";

export default function AuthSahders() {
  return (
    <Shader className="absolute inset-0 -z-10 blur-3xl">
      <Heatmap
        colorA="#3b82f6"
        colorB="#7a5cff"
        stops={[
          { color: "#000", position: 0 },
          { color: "#3b82f6", position: 1 },
        ]}
        scale={1.25}
      />
    </Shader>
  );
}
