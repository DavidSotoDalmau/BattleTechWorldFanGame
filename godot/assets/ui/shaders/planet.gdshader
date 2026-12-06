shader_type canvas_item;
// Vista del planeta desde el puente (equivale al SVG de bridgeView en 20-hub.js): campo de estrellas, planeta con continentes,
// nubes, atmósfera y terminador, rotación lenta.
uniform vec4 land_col : source_color = vec4(0.31, 0.54, 0.32, 1.0);
uniform vec4 sea_col : source_color = vec4(0.18, 0.44, 0.60, 1.0);
uniform vec4 atmo_col : source_color = vec4(0.55, 0.78, 1.0, 1.0);
uniform float seed = 1.0;
uniform float aspect = 3.0;
uniform vec2 center = vec2(0.76, 1.02);
uniform float radius = 0.78;
uniform float has_station = 0.0;

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec3 x) {
	vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5; float s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.02; a *= 0.5; } return s; }

void fragment() {
	vec2 uv = UV;
	// fondo espacial con ligero degradado
	vec3 bg = mix(vec3(0.012, 0.022, 0.05), vec3(0.03, 0.05, 0.09), uv.y);
	vec2 g = floor(uv * vec2(aspect, 1.0) * 140.0);
	float h = hash2(g + seed);
	float tw = 0.6 + 0.4 * sin(TIME * (1.0 + h * 3.0) + h * 40.0);
	float st = step(0.978, h) * tw * (0.35 + 0.65 * hash2(g * 1.7));
	vec2 cell = fract(uv * vec2(aspect, 1.0) * 140.0) - 0.5;
	st *= smoothstep(0.5, 0.05, length(cell));
	bg += vec3(0.85, 0.9, 1.0) * st;

	vec2 p = (uv - center); p.x *= aspect; p /= radius;
	float d = length(p);
	vec3 col = bg; float alpha = 1.0;
	// halo atmosférico
	float halo = exp(-(d - 1.0) * 12.0) * step(1.0, d);
	col += atmo_col.rgb * halo * 0.55;
	if (d < 1.0) {
		float z = sqrt(max(0.0, 1.0 - d * d));
		vec3 n = vec3(p, z);
		float a = TIME * 0.03 + seed;
		vec3 q = vec3(n.x * cos(a) + n.z * sin(a), n.y, -n.x * sin(a) + n.z * cos(a));
		float hh = fbm(q * 2.3 + seed);
		float land = smoothstep(0.50, 0.54, hh);
		float tex = 0.78 + 0.45 * fbm(q * 9.0);
		vec3 c = mix(sea_col.rgb * (0.85 + 0.3 * fbm(q * 5.0)), land_col.rgb * tex, land);
		float ice = smoothstep(0.82, 0.95, abs(q.y)); c = mix(c, vec3(0.9, 0.95, 1.0), ice * 0.7);
		float cl = smoothstep(0.55, 0.82, fbm(q * 3.2 + vec3(TIME * 0.015, 0.0, 10.0)));
		c = mix(c, vec3(1.0), cl * 0.55);
		vec3 L = normalize(vec3(-0.45, 0.35, 0.8));
		float dif = max(dot(n, L), 0.0);
		c *= 0.10 + 1.15 * dif;
		float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 24.0) * (1.0 - land) * 0.35;
		c += spec;
		c += atmo_col.rgb * pow(1.0 - z, 3.0) * (0.25 + dif * 0.9);
		float edge = smoothstep(1.0, 0.994, d);
		col = mix(col, c, edge);
	}
	// luna
	vec2 mp = (uv - vec2(0.13, 0.2)); mp.x *= aspect; float md = length(mp) / 0.035;
	if (md < 1.0) { float mz = sqrt(1.0 - md * md); float ml = max(dot(vec3(mp / 0.035, mz), normalize(vec3(-0.65, 0.45, 0.62))), 0.0); col = mix(col, vec3(0.62, 0.6, 0.55) * (0.1 + ml), smoothstep(1.0, 0.9, md)); }
	// estación orbital
	if (has_station > 0.5) {
		vec2 sp = (uv - vec2(0.42, 0.26)) * vec2(aspect, 1.0);
		float body = step(abs(sp.x), 0.03) * step(abs(sp.y), 0.004);
		float tower = step(abs(sp.x), 0.006) * step(abs(sp.y), 0.02);
		float panel = (step(abs(sp.x + 0.04), 0.008) + step(abs(sp.x - 0.04), 0.008)) * step(abs(sp.y), 0.012);
		col = mix(col, vec3(0.78, 0.82, 0.88), clamp(body + tower, 0.0, 1.0));
		col = mix(col, vec3(0.29, 0.47, 0.72), clamp(panel, 0.0, 1.0));
	}
	// viñeta
	float v = smoothstep(1.25, 0.35, length((uv - 0.5) * vec2(1.0, 1.4)));
	col *= 0.55 + 0.45 * v;
	COLOR = vec4(col, 1.0);
}
