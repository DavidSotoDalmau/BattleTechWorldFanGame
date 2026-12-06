shader_type spatial;
// Terreno por capas: COLOR = pesos (r base, g roca, b tierra/bosque). Mezcla por pendiente, orilla y rejilla hexagonal opcional.
uniform sampler2D tex_base : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D tex_rock : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D tex_dirt : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D nrm_base : hint_normal, repeat_enable, filter_linear_mipmap;
uniform sampler2D nrm_rock : hint_normal, repeat_enable, filter_linear_mipmap;
uniform vec3 col_base : source_color = vec3(0.43, 0.56, 0.29);
uniform vec3 col_rock : source_color = vec3(0.49, 0.48, 0.45);
uniform vec3 col_dirt : source_color = vec3(0.35, 0.45, 0.23);
uniform vec3 col_shore : source_color = vec3(0.3, 0.27, 0.2);
uniform float tex_scale = 0.35;
uniform float water_y = -0.12;
uniform float grid_strength = 0.16;
uniform vec3 grid_color : source_color = vec3(1.0, 1.0, 1.0);
uniform float snow_cover = 0.0;
uniform float rough_base = 0.95;
uniform float foam_amt = 0.55;

varying vec3 wpos;
varying vec3 wnrm;

float hex_edge(vec2 p) {
	float q = (2.0 / 3.0) * p.x;
	float r = (-1.0 / 3.0) * p.x + (sqrt(3.0) / 3.0) * p.y;
	float s = -q - r;
	float rq = round(q); float rr = round(r); float rs = round(s);
	float dq = abs(rq - q); float dr = abs(rr - r); float ds = abs(rs - s);
	if (dq > dr && dq > ds) { rq = -rr - rs; } else if (dr > ds) { rr = -rq - rs; }
	vec2 c = vec2(1.5 * rq, sqrt(3.0) * (rr + rq * 0.5));
	vec2 d = p - c;
	return 0.8660254 - max(abs(d.y), abs(d.x) * 0.8660254 + abs(d.y) * 0.5);
}

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wnrm = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec2 uv = wpos.xz * tex_scale;
	vec2 uv2 = wpos.xz * tex_scale * 0.37 + vec2(0.31, 0.57);
	vec3 b = texture(tex_base, uv).rgb * texture(tex_base, uv2).rgb * 2.0 * col_base;
	vec3 r = texture(tex_rock, uv * 0.8).rgb * 2.0 * col_rock;
	vec3 d = texture(tex_dirt, uv * 1.1).rgb * 2.0 * col_dirt;
	float slope = 1.0 - clamp(wnrm.y, 0.0, 1.0);
	float w_r = clamp(COLOR.g + smoothstep(0.12, 0.38, slope), 0.0, 1.0);
	float w_d = COLOR.b;
	float w_b = COLOR.r;
	float sum = max(w_b + w_d + w_r, 0.001);
	vec3 alb = (b * w_b + d * w_d + r * w_r) / sum;
	float shore = 1.0 - smoothstep(water_y - 0.02, water_y + 0.10, wpos.y);
	alb = mix(alb, col_shore * (0.7 + 0.6 * texture(tex_dirt, uv * 1.7).r), shore * 0.85);
	float foam = smoothstep(0.035, 0.0, abs(wpos.y - (water_y + 0.012))) * foam_amt;
	alb += vec3(foam);
	alb = mix(alb, vec3(0.9, 0.93, 0.97) * (0.85 + 0.15 * texture(tex_base, uv).r), snow_cover * smoothstep(0.1, 0.5, wnrm.y) * 0.9);
	float e = hex_edge(wpos.xz);
	float line = 1.0 - smoothstep(0.0, 0.035, e);
	alb = mix(alb, grid_color, line * grid_strength);
	ALBEDO = alb;
	ROUGHNESS = mix(rough_base, 0.6, shore);
	SPECULAR = 0.25 + 0.4 * shore;
	vec3 nb = texture(nrm_base, uv).rgb;
	vec3 nr = texture(nrm_rock, uv * 0.8).rgb;
	NORMAL_MAP = mix(nb, nr, w_r / sum);
	NORMAL_MAP_DEPTH = 0.8;
}
