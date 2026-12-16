extends Node3D

const COLORS = ["#ed553c", "#2089dd", "#f8ab20", "#a85dcc"]
const GROUPS = ["#b46e4b","#2bb6cf","#ef71a3","#ee932d","#de4c38","#e7bd31","#50a96a","#4164b0"]
const IVORY = "#fff2cd"
const INK = "#25363d"
const GOLD = "#f5bc50"
var camera := Camera3D.new()
var materials := {}
var meshes := {}
var tokens: Array[Node3D] = []
var dice: Array[Node3D] = []
var buildings := Node3D.new()
var lots := {}
var boats: Array[Node3D] = []
var shadows: Array[Node3D] = []
var rolling := false
var marker := Node3D.new()
var bridge
var software_rendering := false
var idle_frames := 0
var busy := false
var yaw := 0.0
var zoom := 1.0
var focus := Vector3.ZERO
var target := Vector3.ZERO
var follow := true
var flying := -1
var current := 0
var label_angle := INF
var time := 0.0
var motion_zoom := 0.0
var examined := Vector3.ZERO

func node(parent: Node3D, at: Vector3) -> Node3D:
	var obj := Node3D.new()
	parent.add_child(obj)
	obj.position = at
	return obj

func shape(parent: Node3D, kind: String, pos: Vector3, size: Vector3, color: String) -> MeshInstance3D:
	if not meshes.has(kind):
		if kind == "box":
			meshes[kind] = BoxMesh.new()
		elif kind == "ball":
			var ball := SphereMesh.new()
			ball.radial_segments = 12
			ball.rings = 6
			meshes[kind] = ball
		else:
			var cone := CylinderMesh.new()
			cone.radial_segments = 4 if kind == "roof" else 16
			cone.height = 1
			cone.top_radius = .08 if kind in ["roof","cone"] else .5
			meshes[kind] = cone
	if not materials.has(color):
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(color)
		mat.roughness = .86
		mat.metallic_specular = .09
		materials[color] = mat
	var obj := MeshInstance3D.new()
	obj.mesh = meshes[kind]
	obj.material_override = materials[color]
	parent.add_child(obj)
	obj.position = pos
	obj.scale = size
	return obj

func box(parent: Node3D, pos: Vector3, size: Vector3, color: String) -> MeshInstance3D:
	return shape(parent, "box", pos, size, color)

func text_at(at: Vector3, value: String, color: String, width: float) -> Label3D:
	var label := Label3D.new()
	label.text = value
	label.font_size = 48
	label.modulate = Color(color)
	label.outline_size = 0
	label.pixel_size = minf(.0051 if width < 1 else .015, width / maxf(96, ThemeDB.fallback_font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,48).x))
	label.rotation.x = -PI/2
	add_child(label)
	label.position = at
	return label

func spot(id: int) -> Vector3:
	if id < 10: return Vector3(5-id,0,5)
	if id < 20: return Vector3(-5,0,15-id)
	if id < 30: return Vector3(id-25,0,-5)
	return Vector3(5,0,id-35)

func board(tiles: Array) -> void:
	# Reuse the softened dice edges on the enamel tiles and tray.
	rounded_mesh()
	for quarter in 4:
		var rail := node(self,Vector3.ZERO)
		rail.rotation.y = quarter*PI/2
		box(rail,Vector3(0,-.002,5.68),Vector3(11.4,.045,.13),"#843831")
		for j in 11:
			box(rail,Vector3(j-5,.024,5.68),Vector3(.089,.025,.089),GOLD).rotation.y = PI/4
		shape(rail,"round",Vector3(5.68,.03,5.68),Vector3(.29,.09,.29),GOLD)
		shape(rail,"ball",Vector3(5.68,.088,5.68),Vector3(.16,.1,.16),"#cf3023")
	box(self,Vector3(0,-.51,0),Vector3(11.58,.38,11.58),"#522f30")
	box(self,Vector3(0,-.33,0),Vector3(11.62,.07,11.62),GOLD)
	box(self,Vector3(0,-.2,0),Vector3(11.59,.21,11.59),"#994936")
	box(self,Vector3(0,-.09,0),Vector3(11.44,.08,11.44),GOLD)
	box(self,Vector3(0,-.05,0),Vector3(11.22,.08,11.22),"#1b5250")
	box(self,Vector3(0,0,0),Vector3(8.89,.05,8.89),GOLD)
	var water := box(self,Vector3(0,.03,0),Vector3(8.77,.04,8.77),"#249e9e")
	var river := ShaderMaterial.new()
	river.shader = preload("res://river.gdshader")
	water.material_override = river
	for i in tiles.size():
		var tile: Dictionary = tiles[i]
		var pos := spot(i)
		var corner := i%10 == 0
		var tint: String = GROUPS[int(tile.group)] if tile.kind == "land" else {"start":"#ef5b3d","festival":"#e9a529","chance":"#4ea06b","market":"#9159ac","transit":"#386185","utility":"#168f9d"}.get(tile.kind,"#ab5b42")
		shape(self,"die",pos,Vector3(.966,.18,.966),tint if corner else IVORY)
		box(self,pos+Vector3(0,.1,-.365),Vector3(.89,.025,.197),tint)
		text_at(pos+Vector3(0,.135,-.362),"%02d" % i,"#ffffff" if corner else INK,.265)
		var title: String = {"start":"← ĐI","visit":"Trạm","detain":"Tạm giữ","chance":"Cơ hội","market":"Chợ","utility":"Tiện ích","transit":"Bến trạm"}.get(tile.kind,tile.name)
		text_at(pos+Vector3(0,.139,.02),title,"#ffffff" if corner else INK,.88)
		if tile.has("price"):
			text_at(pos+Vector3(0,.125,.32),str(int(tile.price)),"#805532",.45)
	add_child(buildings)
	add_child(marker)
	shape(marker,"cone",Vector3.ZERO,Vector3(.25,.25,.25),GOLD).rotation.z = PI
	landscape()

func landscape() -> void:
	# A little riverside town around a tiered pavilion.
	var rng := RandomNumberGenerator.new()
	rng.seed = 63
	for i in 38:
		var at := Vector3(rng.randf_range(-4.1,4.1),.057,rng.randf_range(-4.1,4.1))
		box(self,at,Vector3(rng.randf_range(.1,.46),.012,.026),"#78dace")
	for side in [-1,1]:
		var hill := node(self,Vector3(side*2.87,0,-2.31))
		shape(hill,"ball",Vector3.ZERO,Vector3(2.93,.54,2.71),"#81b955")
		for k in 4:
			var x: float = (k-1.5)*.51
			var h := rng.randf_range(.88,1.6)
			shape(hill,"cone",Vector3(x,h*.5,-.36+sin(k*3.8)*.35),Vector3(1.42,h,1.42),"#206457" if k%2 else "#2b8063")
		for k in 6:
			var x: float = (k-2.5)*.42
			var z := .65+sin(k*2.6)*.25
			box(hill,Vector3(x,.34,z),Vector3(.097,.48,.097),"#905128")
			shape(hill,"ball",Vector3(x,.62,z),Vector3(.51,.68,.51),"#b2d648" if k%2 else "#54a741")
		for k in 3:
			var boat := node(self,Vector3(side*(2.47+.54*k),.13,.48+sin(k*4.3+side)*.62))
			boats.append(boat)
			boat.rotation.y = side*.42
			shape(boat,"round",Vector3(0,-.066,0),Vector3(.43,.01,.97),"#7dded4")
			shape(boat,"ball",Vector3.ZERO,Vector3(.32,.22,.81),"#863c24")
			box(boat,Vector3(0,.27,0),Vector3(.036,.58,.036),INK)
			box(boat,Vector3(.11,.38,0),Vector3(.23,.29,.044),IVORY if k%2 else GOLD)
	shape(self,"round",Vector3(0,.085,-1.92),Vector3(3.63,.22,3.63),"#dfb268")
	shape(self,"round",Vector3(0,.21,-1.92),Vector3(3.44,.09,3.44),"#96c850")
	for side in [-1,1]:
		for j in 3:
			var blossom := node(self,Vector3(side*(1.18+.5*j),.075,.19+sin(j*4.0)*.23))
			shape(blossom,"round",Vector3.ZERO,Vector3(.32,.032,.32),"#68ad4f")
			for petal in 5:
				var a := petal*TAU/5
				shape(blossom,"ball",Vector3(cos(a)*.071,.058,sin(a)*.071),Vector3(.108,.134,.108),"#ff98a1")
			shape(blossom,"ball",Vector3(0,.114,0),Vector3(.092,.087,.092),GOLD)
	var hall := node(self,Vector3(0,.3,-1.79))
	hall.rotation.y = .32
	box(hall,Vector3(0,.025,0),Vector3(2.24,.17,1.73),"#8c4825")
	for j in 4:
		box(hall,Vector3(0,.081-j*.034,.88+j*.11),Vector3(.8,.07,.13),"#e8b46f")
	for k in 3:
		var w := 1.96-k*.45
		var y := .81*k
		box(hall,Vector3(0,y+.28,0),Vector3(w*.86,.61,w*.71),"#f9c46b")
		for j in [-2,-1,0,1,2]:
			box(hall,Vector3(j*w*.176,y+.28,w*.37),Vector3(.12,.57,.1),"#aa3524")
		for side in [-1,1]:
			for j in [-1,0,1]:
				box(hall,Vector3(side*w*.432,y+.31,j*w*.22),Vector3(.04,.37,w*.13),"#843129")
			shape(hall,"ball",Vector3(side*(w*.50),y+.43,w*.417),Vector3(.2,.273,.2),"#ed3520")
			box(hall,Vector3(side*(w*.50),y+.263,w*.417),Vector3(.043,.119,.043),GOLD)
		box(hall,Vector3(0,y+.32,w*.36),Vector3(w*.235,.48,.047),"#47232b")
		box(hall,Vector3(0,y+.59,0),Vector3(w+.27,.085,w*.93),"#793435")
		box(hall,Vector3(0,y+.65,0),Vector3(w+.3,.095,w*.93),GOLD)
		shape(hall,"roof",Vector3(0,y+.87,0),Vector3(1.64*w,.51,1.64*w),"#cb4122").rotation.y = PI/4
		# Gold ridge seams and upturned eaves.
		for corner in 4:
			var beam := node(hall,Vector3(0,y+.7,0))
			beam.rotation.y = PI/4+corner*PI/2
			var run := w*.7
			box(beam,Vector3(run*.59,.215,0),Vector3(Vector2(run,.43).length(),.048,.047),GOLD).rotation.z = -atan2(.43,run)
			box(beam,Vector3(run*1.1,.073,0),Vector3(.25,.064,.064),GOLD).rotation.z = .68
	shape(hall,"cone",Vector3(0,2.93,0),Vector3(.35,.62,.35),GOLD)
	for i in 7:
		var y := .16+.16*sin(i*PI/6)
		box(self,Vector3(0,y,-.55+i*.17),Vector3(.97,.11,.18),"#da7033")
		for side in [-1,1]:
			box(self,Vector3(side*.49,y+.12,-.55+i*.17),Vector3(.064,.26,.17),"#a42820")
	# Felt rolling area and inlaid rails.
	shape(self,"die",Vector3(0,.065,2.35),Vector3(7.87,.09,3.31),GOLD)
	shape(self,"die",Vector3(0,.113,2.35),Vector3(7.76,.06,3.2),"#155c52")
	text_at(Vector3(0,.19,3.54),"TỶ PHÚ  •  VIỆT NAM","#ffe4a0",3.82)
	for side in [-1,1]:
		shape(self,"round",Vector3(side*2.98,.151,2.1),Vector3(.89,.01,.89),"#0a473f")
		for j in 8:
			var a := j*TAU/8
			box(self,Vector3(side*2.98+cos(a)*.67,.151,2.1+sin(a)*.67),Vector3(.25,.012,.097),"#dea84e").rotation.y = -a
		shadows.append(shape(self,"round",Vector3(side*.785,.153,2.06),Vector3(1.41,.01,1.36),"#09453f"))
		for j in 3:
			shape(self,"round",Vector3(side*2.98,.19+.09*j,2.1),Vector3(.66,.078,.66),GOLD if j%2 else "#f09b2f")
		shape(self,"round",Vector3(side*2.98,.42,2.1),Vector3(.45,.04,.45),"#ffd969")
		box(self,Vector3(side*2.98,.449,2.1),Vector3(.158,.015,.158),"#894216")
		for j in 4:
			var x: float = side*(1.93+j*.54)
			shape(self,"round",Vector3(x,.093,3.57),Vector3(.14,.112,.14),GOLD)

func pawn(i: int) -> Node3D:
	var root := node(self,Vector3.ZERO)
	var tint: String = COLORS[i]
	var skin: String = ["#ffc38c","#e9a875","#ffc59a","#f5ac7c"][i]
	shape(root,"round",Vector3(0,.034,0),Vector3(.57,.068,.57),tint)
	shape(root,"round",Vector3(0,.074,0),Vector3(.53,.024,.53),GOLD)
	var body := node(root,Vector3.UP*.08)
	body.name = "Body"
	shape(body,"cone",Vector3(0,.195,0),Vector3(.42,.285,.36),tint)
	shape(body,"round",Vector3(0,.196,0),Vector3(.29,.038,.245),GOLD)
	shape(body,"ball",Vector3(0,.313,0),Vector3(.346,.096,.293),IVORY)
	var head := node(body,Vector3(0,.491,.018))
	head.rotation.x = -.41
	shape(head,"ball",Vector3(0,.03,-.047),Vector3(.5,.48,.47),"#452636")
	shape(head,"ball",Vector3(0,0,.031),Vector3(.472,.443,.436),skin)
	shape(head,"ball",Vector3(0,-.071,.234),Vector3(.061,.028,.018),"#a64439")
	for side in [-1,1]:
		shape(body,"ball",Vector3(.108*side,.052,.047),Vector3(.151,.11,.21),INK)
		shape(body,"ball",Vector3(.179*side,.235,.036),Vector3(.153,.156,.154),tint)
		shape(body,"ball",Vector3(.211*side,.198,.109),Vector3(.114,.121,.12),skin)
		shape(head,"ball",Vector3(.089*side,.015,.232),Vector3(.055,.079,.036),INK)
		shape(head,"ball",Vector3(.138*side,-.038,.202),Vector3(.062,.039,.022),"#ef8070")
	match i:
		0: # Nón lá with a red silk band.
			shape(head,"cone",Vector3(0,.272,0),Vector3(.68,.248,.68),"#ffda85")
			shape(head,"round",Vector3(0,.152,0),Vector3(.68,.037,.68),tint)
		1: # River captain.
			shape(head,"round",Vector3(0,.218,0),Vector3(.51,.142,.51),IVORY)
			shape(head,"round",Vector3(0,.151,.111),Vector3(.44,.052,.427),tint)
			shape(head,"ball",Vector3(0,.222,.247),Vector3(.091,.094,.044),GOLD)
		2: # Festival turban.
			for j in 3:
				shape(head,"round",Vector3(0,.146+.056*j,0),Vector3(.542-.041*j,.065,.542-.041*j),tint if j!=1 else IVORY)
			shape(head,"ball",Vector3(.156,.237,.185),Vector3(.148,.145,.115),"#ed4536")
		3: # Twin buns with plum ribbons.
			for side in [-1,1]:
				shape(head,"ball",Vector3(side*.21,.17,-.036),Vector3(.238,.23,.23),"#452636")
				shape(head,"ball",Vector3(side*.19,.16,.106),Vector3(.167,.127,.125),tint)
			shape(head,"round",Vector3(0,.141,0),Vector3(.486,.056,.486),tint)
	return root

func rounded_mesh() -> void:
	# Project subdivided box vertices onto a rounded cube.
	if not meshes.has("die"):
		var src := BoxMesh.new()
		src.subdivide_width = 15
		src.subdivide_height = 15
		src.subdivide_depth = 15
		var arrays := src.get_mesh_arrays()
		var vertices: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
		var normals: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
		for n in vertices.size():
			var inner := vertices[n].clamp(Vector3.ONE*-.394,Vector3.ONE*.394)
			normals[n] = (vertices[n]-inner).normalized()
			vertices[n] = inner + normals[n]*.106
		arrays[Mesh.ARRAY_VERTEX] = vertices
		arrays[Mesh.ARRAY_NORMAL] = normals
		var rounded := ArrayMesh.new()
		rounded.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
		meshes["die"] = rounded

func die() -> Node3D:
	var root := node(self,Vector3.ZERO)
	shape(root,"die",Vector3.ZERO,Vector3.ONE,"#fff8e9")
	for n in 6:
		var face := node(root,Vector3.ZERO)
		face.rotation = Vector3(-FACE[n].x,0,-FACE[n].z)
		var points: Array = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n]
		for k in points:
			var r := .222 if n == 0 else .159
			shape(face,"round",Vector3((k%3-1)*.264,.502,(floori(k/3.0)-1)*.264),Vector3(r,.017,r),"#d73527" if n in [0,3] else INK)
	return root

const FACE = [Vector3.ZERO,Vector3(PI/2,0,0),Vector3(0,0,PI/2),Vector3(0,0,-PI/2),Vector3(-PI/2,0,0),Vector3(PI,0,0)]

func _ready() -> void:
	add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.current = true
	var sun := DirectionalLight3D.new()
	add_child(sun)
	sun.rotation_degrees = Vector3(-54,-35,0)
	sun.shadow_enabled = true
	sun.shadow_opacity = .37
	sun.light_energy = .46
	sun.directional_shadow_max_distance = 44
	var env := Environment.new()
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#fff5e8")
	env.ambient_light_energy = .29
	camera.environment = env
	if not OS.has_feature("web"): return
	bridge = JavaScriptBridge.get_interface("typhu")
	software_rendering = bridge.lowPower
	if software_rendering:
		get_viewport().msaa_3d = Viewport.MSAA_DISABLED
		sun.shadow_enabled = false
	board(JSON.parse_string(bridge.tiles))
	for i in 4:
		tokens.append(pawn(i))
	for i in 2:
		dice.append(die())
		dice[i].position = Vector3((i-.5)*1.57,.662,2.06)
		dice[i].rotation = FACE[[4,2][i]]
	bridge.ready()

func seat_point(pos: int, seat: int, stacked: bool) -> Vector3:
	var shift := Vector3((seat%2-.5)*.49,.1,(floori(seat/2.0)-.5)*.48) if stacked else Vector3.UP*.1
	return spot(pos)+shift

func property_model(lot: Node3D, level: int, tint: String) -> void:
	var home := node(lot,Vector3(.298,.128,-.291))
	var glass := "#225368"
	var width := .26 if level == 1 else .334
	box(home,Vector3.ZERO,Vector3(width+.047,.038,.35),"#754335")
	for floor_id in level:
		var y := .096+.145*floor_id
		box(home,Vector3(0,y,0),Vector3(width,.15,.275),IVORY if level < 4 else glass)
		box(home,Vector3(0,y+.07,0),Vector3(width+.026,.032,.305),tint)
		for side in [-1,1]:
			var window := glass if level < 4 else "#ffdb83"
			box(home,Vector3(side*.075,y,.14),Vector3(.079,.088,.018),window)
			box(home,Vector3(side*width*.5,y,0),Vector3(.022,.084,.147),window)
	var top := .18+.145*(level-1)
	if level < 4:
		shape(home,"roof",Vector3(0,top+.082,0),Vector3(width*1.71,.17,.53),tint).rotation.y = PI/4
		if level >= 2:
			box(home,Vector3(.087,top+.13,-.063),Vector3(.069,.15,.072),GOLD)
		if level == 3:
			box(home,Vector3(0,top-.105,.175),Vector3(.346,.045,.084),GOLD)
	else:
		box(home,Vector3(0,top+.047,0),Vector3(.24,.085,.21),tint)
		if level == 5:
			shape(home,"ball",Vector3(0,top+.094,0),Vector3(.256,.24,.236),GOLD)
			shape(home,"cone",Vector3(0,top+.222,0),Vector3(.062,.154,.062),GOLD)

func redraw(s: Dictionary) -> void:
	# Only rebuild changed deeds. A roll normally leaves the whole street intact.
	for key in lots.keys():
		if not s.deeds.has(key) or lots[key].deed != s.deeds[key]:
			lots[key].model.queue_free()
			lots.erase(key)
	for key in s.deeds:
		if lots.has(key): continue
		var d: Dictionary = s.deeds[key]
		var lot := node(buildings,spot(int(key)))
		lots[key] = {"deed":d, "model":lot}
		var color: String = "#726962" if d.mortgaged else COLORS[int(d.owner)]
		box(lot,Vector3(0,.127,.432),Vector3(.88,.066,.083),color)
		if d.level > 0:
			property_model(lot,int(d.level),color)
		elif d.mortgaged:
			for signum in [-1,1]:
				box(lot,Vector3(.31,.151,-.31),Vector3(.21,.025,.05),"#a83227").rotation.y = signum*PI/4
		else:
			shape(lot,"round",Vector3(.31,.146,-.31),Vector3(.192,.062,.192),color)
	current = int(s.active)
	for i in tokens.size():
		tokens[i].visible = i < s.players.size() and not s.players[i].out
		if not tokens[i].visible: continue
		var cell: int = s.players[i].position
		var stacked := false
		for j in s.players.size():
			if i != j and not s.players[j].out and s.players[j].position == cell: stacked = true
		tokens[i].position = seat_point(cell,i,stacked)
		# Leave room for the high-rise at the back right of a developed tile.
		if s.deeds.has(str(cell)) and s.deeds[str(cell)].level > 0:
			tokens[i].position += Vector3(-.103,0,.136)
			if stacked and i == 1: tokens[i].position.z += .12
		tokens[i].scale = Vector3.ONE*(.74 if stacked else 1.0)
	if follow: target = tokens[current].position

func celebrate(effect: Dictionary, speed: float) -> void:
	var id := int(effect.tile)
	var lot: Node3D = lots[str(id)].model
	var burst := node(self,spot(id)+Vector3.UP*.18)
	var tw := create_tween().set_parallel()
	var duration := .63*speed
	lot.scale.y = .04
	tw.tween_property(lot,"scale:y",1.0,duration*.86).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	for j in 10:
		var a := j*TAU/10
		var spark := box(burst,Vector3.ZERO,Vector3(.074,.133,.074),GOLD if j%2 else IVORY)
		var dest := Vector3(cos(a)*.67,.71+.39*(j%2),sin(a)*.67)
		tw.tween_property(spark,"position",dest,duration).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tw.tween_property(spark,"rotation:z",a+PI,duration)
		tw.tween_property(spark,"scale",Vector3.ONE*.002,duration*.44).set_delay(duration*.56)
	if effect.type == "buy":
		var coin := shape(burst,"round",Vector3.UP*1.44,Vector3(.41,.066,.41),GOLD)
		tw.tween_property(coin,"position:y",.075,duration).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)
		tw.tween_property(coin,"rotation:x",TAU,duration)
	await tw.finished
	burst.queue_free()

func perform(packet: Dictionary) -> void:
	busy = true
	var speed: float = packet.speed
	var actor: int = packet.seat
	for event in packet.events:
		if event.type == "dice":
			rolling = true
			var tw := create_tween().set_parallel()
			for i in 2:
				var obj := dice[i]
				var final: Vector3 = FACE[int(event.dice[i])-1]
				var start := obj.rotation
				var origin := obj.position
				tw.tween_method(_spin.bind(obj,start,final,origin,i),0.0,1.0,(.86+.09*i)*speed).set_delay(.052*i*speed)
			await tw.finished
			rolling = false
			bridge.landed(packet.serial,int(event.dice[0]),int(event.dice[1]))
		if event.type == "move":
			flying = actor
			var at: int = event.from
			while at != event.to:
				at = (at+1)%40
				var tw := create_tween()
				tw.tween_method(_hop.bind(tokens[actor],tokens[actor].position,spot(at)+Vector3.UP*.13),0.0,1.0,.115*speed)
				await tw.finished
			flying = -1
		if event.type == "detained":
			var tw := create_tween()
			tw.tween_method(_hop.bind(tokens[actor],tokens[actor].position,spot(10)+Vector3.UP*.13),0.0,1.0,.37*speed)
			await tw.finished
	redraw(packet.state)
	if packet.faces.size() == 2:
		for j in 2: dice[j].rotation = FACE[int(packet.faces[j])-1]
	if packet.effect != null:
		await celebrate(packet.effect,speed)
	busy = false
	bridge.done(packet.serial)

func _spin(t: float, obj: Node3D, start: Vector3, final: Vector3, origin: Vector3, i: int) -> void:
	# Three diminishing ballistic arcs, followed by a short rock onto the P1 face.
	var arc := 0 if t < .59 else (1 if t < .85 else 2)
	var bounds := [0.0,.59,.85,1.0]
	var phase := inverse_lerp(bounds[arc],bounds[arc+1],t)
	var height: float = [1.42,.30,.081][arc]*4*phase*(1-phase)
	var side := i*2-1
	var progress := 1.0-pow(1.0-minf(1,t/.85),2)
	var spin := Vector3(TAU*2,TAU*side,TAU*side)
	obj.rotation = start.lerp(final+spin,progress)
	obj.rotation.z += side*.11*sin(phase*PI) if arc==2 else 0.0
	var offset := Vector3(side*.49*sin(t*PI),0,-(.54+.14*i)*sin(t*PI))
	# Support height of the rounded box at its current orientation.
	var up := (obj.basis.transposed()*Vector3.UP).abs()
	var lift := .394*(up.x+up.y+up.z-1.0)
	obj.position = origin + offset + Vector3.UP*(height+lift)
	shadows[i].position = Vector3(origin.x,.153,origin.z)+offset
	shadows[i].scale = Vector3(1.41,.01,1.36)*(1.0-height*.26)
	if t >= 1.0:
		obj.rotation = final
		obj.position = origin

func _hop(t: float, obj: Node3D, start: Vector3, end: Vector3) -> void:
	obj.position = start.lerp(end,t)+Vector3.UP*(.32*sin(t*PI))
	if follow: target = obj.position

func _process(delta: float) -> void:
	if bridge == null: return
	var size := Vector2i(bridge.w,bridge.h)
	var refresh := get_window().size != size or busy
	if get_window().size != size: get_window().size = size
	time += delta
	for j in boats.size():
		boats[j].position.y = .143+.019*sin(time*1.7+j)
		boats[j].rotation.z = .084*sin(time*1.6+j)
	refresh = refresh or yaw != float(bridge.angle) or zoom != float(bridge.zoom) or follow != bool(bridge.follow)
	yaw = float(bridge.angle)
	zoom = float(bridge.zoom)
	follow = bridge.follow
	if not busy:
		var raw: String = bridge.take()
		if raw != "":
			refresh = true
			perform(JSON.parse_string(raw))
	# Keep polling the JS bridge and advancing tweens even between idle paints.
	if software_rendering:
		if refresh or bridge.hit or idle_frames == 0:
			RenderingServer.render_loop_enabled = true
			idle_frames = 11
		else:
			RenderingServer.render_loop_enabled = false
			idle_frames -= 1
	if rolling and follow: target = Vector3(0,0,2)
	elif follow and flying < 0: target = tokens[current].position
	var tilt := .84
	var aspect := float(size.x)/maxf(1,size.y)
	var span := 12.35*(absf(cos(yaw))+absf(sin(yaw)))
	camera.size = maxf(span/aspect,span*sin(tilt)+1.34)/zoom
	motion_zoom = lerpf(motion_zoom, .32 if rolling and follow else (.19 if follow and flying >= 0 else 0.0), 1.0-exp(-delta*5))
	var camera_zoom := minf(zoom*(1.0+motion_zoom),3.0)
	camera.size /= camera_zoom
	var centre := target if follow else examined
	var wanted := Vector3(centre.x,0,centre.z)*clampf(1.0-1.0/camera_zoom,0,.8)
	focus = focus.lerp(wanted,1.0-exp(-delta*7))
	camera.position = focus+Vector3(sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt))*22
	camera.look_at(focus,Vector3.UP)
	for token in tokens:
		token.rotation.y = yaw
		var body := token.get_node("Body") as Node3D
		body.position.y = .08+.013*sin(time*3+token.get_index())
		body.rotation.z = .16*sin(time*21) if flying>=0 and token==tokens[flying] else 0.0
	var snapped := roundf(yaw/(PI*.5))*PI*.5
	if snapped != label_angle:
		label_angle = snapped
		for child in get_children():
			if child is Label3D: child.rotation.y = snapped
	marker.visible = tokens[current].visible
	marker.position = tokens[current].position+Vector3.UP*(1.27+.08*sin(time*4))
	if bridge.hit:
		var pt := Vector2(bridge.px,bridge.py)
		var point = Plane(Vector3.UP,.1).intersects_ray(camera.project_ray_origin(pt),camera.project_ray_normal(pt))
		var id := -1
		if point != null:
			for k in 40:
				var diff: Vector3 = point-spot(k)
				if absf(diff.x)<.5 and absf(diff.z)<.5: id=k
		if id >= 0: examined = spot(id)
		bridge.pick(id)
