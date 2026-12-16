shader_type spatial;
render_mode unshaded;

void fragment() {
	vec2 p = UV * vec2(12.0, 30.0);
	float wave = sin(p.y + TIME * 0.8 + sin(p.x * 2.5 + TIME * 0.35));
	float ripple = sin(p.y * 2.6 - TIME * 0.6 + cos(p.x * 4.0));
	float depth = smoothstep(0.1, 0.75, distance(UV, vec2(0.5)));
	vec3 water = mix(vec3(0.045,0.48,0.53), vec3(0.21,0.81,0.73), depth);
	ALBEDO = water + 0.026 * wave + 0.11 * smoothstep(1.56, 2.0, wave + ripple);
}
