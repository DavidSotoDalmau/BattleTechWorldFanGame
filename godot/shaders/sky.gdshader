shader_type sky;
// Cielo procedural: degradado, disco solar, nubes fbm y estrellas de noche.
uniform vec3 top_col : source_color = vec3(0.24, 0.43, 0.68);
uniform vec3 horizon_col : source_color = vec3(0.74, 0.82, 0.9);
uniform vec3 ground_col : source_color = vec3(0.55, 0.6, 0.64);
uniform vec3 sun_col : source_color = vec3(1.0, 0.95, 0.85);
uniform float sun_size = 0.012;
uniform float cloud_cover = 0.45;
uniform vec3 cloud_col : source_color = vec3(1.0, 1.0, 1.0);
uniform float cloud_speed = 0.006;
uniform float stars = 0.0;
uniform float exposure = 1.0;

float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
	vec2 i = floor(p); vec2 f = fract(p);
	float a = hash21(i); float b = hash21(i + vec2(1.0, 0.0)); float c = hash21(i + vec2(0.0, 1.0)); float d = hash21(i + vec2(1.0, 1.0));
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * vnoise(p); p *= 2.03; a *= 0.5; } return v; }

void sky() {
	vec3 d = EYEDIR;
	float h = clamp(d.y, -1.0, 1.0);
	vec3 col = mix(horizon_col, top_col, pow(clamp(h, 0.0, 1.0), 0.55));
	if (h < 0.0) { col = mix(horizon_col, ground_col, clamp(-h * 4.0, 0.0, 1.0)); }
	vec3 sdir = normalize(LIGHT0_DIRECTION);
	float sd = dot(d, sdir);
	col += sun_col * pow(max(sd, 0.0), 8.0) * 0.18;
	col += sun_col * smoothstep(1.0 - sun_size, 1.0 - sun_size * 0.35, sd) * 12.0 * (LIGHT0_ENABLED ? 1.0 : 0.0);
	if (h > 0.0) {
		vec2 uv = d.xz / (d.y + 0.25) * 1.6 + vec2(TIME * cloud_speed, 0.0);
		float c = fbm(uv);
		float m = smoothstep(1.0 - cloud_cover, 1.0 - cloud_cover + 0.28, c) * smoothstep(0.0, 0.2, h);
		vec3 cc = cloud_col * (0.55 + 0.45 * clamp(sdir.y + 0.4, 0.0, 1.0));
		col = mix(col, cc, m * 0.88);
		if (stars > 0.0) {
			vec2 su = d.xz / (d.y + 0.3) * 60.0;
			col += vec3(step(0.992, hash21(floor(su))) * stars * (1.0 - m));
		}
	}
	COLOR = col * exposure;
}
