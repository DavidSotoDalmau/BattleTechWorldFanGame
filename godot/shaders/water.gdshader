shader_type spatial;
render_mode cull_disabled;
// Agua animada (o lava con lava=true). Sin textura de pantalla/profundidad: compatible con gl_compatibility.
uniform sampler2D normal_tex : hint_normal, repeat_enable, filter_linear_mipmap;
uniform sampler2D lava_tex : source_color, repeat_enable, filter_linear_mipmap;
uniform vec3 shallow_col : source_color = vec3(0.24, 0.5, 0.62);
uniform vec3 deep_col : source_color = vec3(0.04, 0.16, 0.26);
uniform float alpha_base = 0.62;
uniform float wave_speed = 0.035;
uniform float wave_scale = 0.28;
uniform bool lava = false;
uniform float lava_energy = 1.25;

varying vec2 wxz;

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wxz = w.xz;
	if (!lava) { VERTEX.y += sin(w.x * 2.1 + TIME * 1.3) * 0.004 + cos(w.z * 1.7 + TIME * 1.1) * 0.004; }
}

void fragment() {
	float spd = lava ? 0.008 : wave_speed;
	vec3 n1 = texture(normal_tex, wxz * wave_scale + vec2(TIME * spd, TIME * spd * 0.6)).rgb;
	vec3 n2 = texture(normal_tex, wxz * wave_scale * 1.9 - vec2(TIME * spd * 0.8, TIME * spd * 1.2)).rgb;
	NORMAL_MAP = normalize(n1 + n2 - vec3(1.0)) * 0.5 + vec3(0.5);
	NORMAL_MAP_DEPTH = lava ? 0.3 : 1.0;
	float fres = pow(1.0 - clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0), 3.0);
	if (lava) {
		vec3 l = texture(lava_tex, wxz * 0.25 + vec2(TIME * 0.01, 0.0)).rgb;
		vec3 l2 = texture(lava_tex, wxz * 0.43 - vec2(0.0, TIME * 0.013)).rgb;
		vec3 m = max(l, l2 * 0.9);
		ALBEDO = m * 0.2;
		EMISSION = m * lava_energy * (0.85 + 0.15 * sin(TIME * 2.0 + wxz.x * 3.0));
		ROUGHNESS = 0.7;
		ALPHA = 1.0;
	} else {
		ALBEDO = mix(shallow_col, deep_col, 0.35);
		ROUGHNESS = 0.06;
		SPECULAR = 0.9;
		EMISSION = shallow_col * 0.06;
		ALPHA = clamp(alpha_base + fres * 0.3, 0.0, 0.95);
	}
}
