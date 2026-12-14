extends Control
const big = preload("res://assets/BarlowCondensed_700Bold.ttf")
const face = preload("res://assets/SpaceGrotesk_700Bold.ttf")
const gold = Color("ffbd70")
const white = Color("fff5de")
const cyan = Color("75fff1")
const red = Color("ff8468")
const dark = Color("07121ef0")
var game
var buttons = []
var focus = -1
var cursor = Vector2(-10, -10)
var background = GradientTexture2D.new()


func _ready():
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var grad = Gradient.new()
	grad.colors = PackedColorArray([Color("030d19ff"), Color("051321e3"), Color("04142610")])
	grad.offsets = PackedFloat32Array([0, .38, .78])
	background.gradient = grad
	background.width = 512
	background.fill_to = Vector2(1, 0)


func text(s, x, y, sz = 16, col = white, font = face, align = 0):
	var a = str(s)
	var point = Vector2(
		x - font.get_string_size(a, HORIZONTAL_ALIGNMENT_LEFT, -1, sz).x * align * .5, y
	)
	draw_string(
		font, point + Vector2(1, 2), a, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, Color("010812af")
	)
	draw_string(font, point, a, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, col)


func block(x, y, w, h, c):
	draw_rect(Rect2(x, y, w, h), c)


func meter(x, y, w, f, c):
	block(x, y, w, 6, Color("0b1520"))
	block(x, y, w * clampf(f, 0, 1), 6, c)


func clock(s):
	return "%02d:%02d" % [int(s.d.time / 60.), int(s.d.time) % 60]


func button(row, x, y, w, primary):
	var r = Rect2(x, y, w, 46)
	var hover = r.has_point(cursor) or focus == buttons.size()
	buttons.append([r, row[1]])
	draw_rect(r, (white if hover else gold) if primary else (Color("234156") if hover else dark))
	if not primary:
		block(x, y, 3, 46, gold if hover else cyan)
	if primary:
		draw_string(face, Vector2(x + 18, y + 29), row[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 16, dark)
		draw_string(face, Vector2(x + w - 39, y + 30), ">", HORIZONTAL_ALIGNMENT_LEFT, -1, 22, dark)
	else:
		text(row[0], x + 18, y + 29, 15, white)


func menu():
	draw_texture_rect(background, Rect2(Vector2.ZERO, size), false)
	var x = 74
	text("M  /  04     MERIDIAN     +     FLIGHT ARCHIVE", x, 64, 14, white)
	var home = game.screen == "home"
	var top = 209 if home else 115
	block(x, top - 4, 40, 2, gold)
	text(game.kicker.to_upper(), x + 54, top, 15, gold)
	text(game.title.to_upper(), x, top + (117 if home else 72), 137 if home else 79, white, big)
	var y = top + (163 if home else 107)
	for line in game.copy.split("\n"):
		text(line, x, y, 17, Color("e0eced"))
		y += 25
	y += 13
	for row in game.rows:
		button(
			row,
			x,
			y,
			317 if home else 560,
			buttons.is_empty() and game.screen not in ["chart", "upgrade", "puzzle"]
		)
		y += 54
	text("HOLLOW SUN   /   NATIVE EDITION", x, 684, 13, Color("bbd3dc"))
	text(
		"M   AUDIO " + ("OFF" if game.muted else "ON") + "       F11   FULLSCREEN",
		1212,
		684,
		13,
		white,
		face,
		2
	)


func marker(p, label, c, force = false):
	var cam = game.world.cam
	var pt = cam.unproject_position(p)
	if cam.is_position_behind(p):
		if not force:
			return
		var v = cam.to_local(p)
		pt = Vector2(640 + signf(v.x) * 1000, 360 - clampf(v.y, -160, 160))
	if not force and not Rect2(26, 60, 1228, 566).has_point(pt):
		return
	pt = pt.clamp(Vector2(93, 118), Vector2(1187, 548))
	if pt.y < 202 and pt.x > 1070:
		pt.x = 1054
	if pt.distance_to(Vector2(640, 477)) < 65:
		pt.y = 398
	var pts = PackedVector2Array()
	for i in 5:
		pts.append(pt + Vector2.UP.rotated(i * PI / 2) * 12)
	draw_polyline(pts, c, 2, true)
	if label != "":
		var w = face.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
		block(pt.x - w / 2 - 6, pt.y + 15, w + 12, 20, dark)
		text(label, pt.x, pt.y + 30, 13, c, face, 1)


func radar(s):
	var mid = Vector2(1171, 101)
	draw_circle(mid, 73, Color("071524c7"))
	draw_arc(mid, 73, 0, TAU, 64, Color("9fe3ea8a"), 1.5, true)
	draw_circle(mid, 23, Color("45576d"))
	draw_circle(mid, 20, dark)
	for i in s.available():
		dot(mid, s, s.PORTS[i], cyan, 3)
	for i in 5:
		if not s.d.records.has(i):
			dot(mid, s, s.relics[i], gold, 1.8)
	for e in s.enemies:
		dot(mid, s, e.p, red, 3)
	dot(mid, s, s.objective(), gold, 5)
	var tip = mid + Vector2(s.pos.x, s.pos.z).rotated(-s.yaw) * .153
	draw_colored_polygon([tip + Vector2(0, -8), tip + Vector2(5, 6), tip + Vector2(-5, 6)], white)
	text("%d m     /     %s" % [s.pos.y, clock(s)], mid.x, 197, 13, white, face, 1)


func dot(mid, s, p, c, r):
	draw_circle(mid + Vector2(p.x, p.z).rotated(-s.yaw) * .153, r, c)


func flight():
	var s = game.s
	if s.damage_time > 3.6:
		draw_rect(Rect2(0, 0, 1280, 720), Color(1, .2, .1, .51), false, 10)
	if s.shield > 0:
		draw_rect(Rect2(0, 0, 1280, 720), cyan, false, 4)
	if game.visor:
		draw_arc(Vector2(640, 360), 8, 0, TAU, 16, cyan, 1.6)
	var task = s.DISTRICTS[s.selected] if s.selected < 4 else "Flight recorder"
	var detail = "R   /   Cruise to beacon"
	var alert = ""
	var prompt = ""
	var dist = s.pos.distance_to(s.objective())
	if s.cruise:
		detail = "Cruise active   /   WASD to disengage"
	if s.dock() >= 0:
		prompt = "F   /   Link to " + s.DISTRICTS[s.dock()]
	if s.mode == "escort":
		task = "Escort the barge"
		detail = "Transit %d%%    /    Hull %d%%" % [s.escort * 100, s.integrity]
		prompt = (
			"Return to the barge   /   R"
			if dist > 103
			else (
				"F   Repair   /   25 boost"
				if s.integrity < 96 and dist < 65
				else "Stay within 103 m"
			)
		)
		if s.escort >= 1:
			prompt = "Clear remaining drones"
	if s.mode == "forge":
		task = "Capture seal %d" % [s.d.seals + 1]
		detail = "Link %d%%   /   %d guards" % [s.hold * 100, s.enemies.size()]
		prompt = "Hold position   /   J to pulse" if dist < 38 else "R   /   Cruise to seal"
	if s.mode == "boss":
		task = ["Break the locks", "Purge the guard", "Overload the eye"][s.d.phase]
		detail = "Match lock altitude  /  hold J" if s.d.phase == 0 else "C   Track     E   Barrier"
		block(459, 24, 362, 65, dark)
		text("THE WARDEN    /    0%d" % (s.d.phase + 1), 640, 58, 19, gold, face, 1)
		var life = 0.
		for u in s.locks:
			life += u.hp
		meter(
			472,
			76,
			336,
			s.enemies.size() / 6. if s.d.phase == 1 else life / (396. if s.d.phase == 0 else 600.),
			red
		)
		if s.target.is_empty():
			prompt = "R   /   Move into range"
		if s.shock < 1.65 or s.waves.any(func(w): return not w.used and w.r < s.radius(s.pos)):
			alert = (
				"SHOCK FRONT   /   CLIMB ABOVE 710 m"
				if absf(s.pos.y - 670) < 40 and s.shield <= 0
				else "SHOCK FRONT   /   CLEAR"
			)
		if s.d.phase == 2:
			prompt = "E   Reflect gaze in %.1f s" % s.gaze
			if s.exposed > 0:
				prompt = "J   Eye exposed   /   %.1f s" % s.exposed
			if s.gaze < 2.6:
				alert = (
					(
						"REFLECTING"
						if s.shield > s.gaze
						else ("E   BARRIER NOW" if s.gaze < 1.7 else "PREPARE BARRIER")
					)
					+ "   /   %.1f s" % s.gaze
				)
				prompt = ""
	if s.mode != "boss":
		marker(s.objective(), "%d m" % dist, gold, true)
	for e in s.enemies + s.locks:
		if e.lock and s.d.phase == 2 and s.exposed <= 0:
			continue
		var targeted = e == s.target
		marker(
			e.p,
			"J  %d HP" % ceil(e.hp) if targeted else ("LOCK" if e.lock else ""),
			red if not e.lock else gold,
			targeted or e.lock
		)
	if s.scan > 5:
		for i in 5:
			if not s.d.records.has(i) and s.selected != i + 4:
				marker(s.relics[i], "Echo", gold)
	radar(s)
	block(30, 26, 334, 100, Color("04111dc9"))
	text(
		"%d / 3 ONLINE     ·     %d / 5 VOICES" % [s.d.done.size(), s.d.records.size()],
		46,
		49,
		13,
		gold
	)
	text(task.to_upper(), 46, 87, 38, white, big)
	text(detail, 46, 112, 14)
	if alert != "" or game.notice_time > 0:
		var msg = alert if alert != "" else game.notice
		var w = face.get_string_size(msg, HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x + 34
		block(640 - w / 2, 120, w, 40, dark)
		block(640 - w / 2, 158, w, 2, cyan if alert != "" else gold)
		text(msg, 640, 146, 15, cyan if alert != "" else white, face, 1)
	block(0, 579, 1280, 141, Color("06111c97"))
	text("HULL    %d / %d" % [ceil(s.hull), s.max_hull()], 44, 609, 13)
	meter(44, 619, 232, s.hull / s.max_hull(), cyan)
	text("BOOST", 44, 648, 13)
	meter(44, 658, 232, s.fuel / 100., red if s.exhausted else gold)
	if prompt != "":
		block(445, 614, 390, 39, dark)
		text(prompt, 640, 639, 16, cyan, face, 1)
	var scan = "SCAN" if s.scan <= 0 else "%ds" % ceil(s.scan)
	var barrier = (
		"ACTIVE" if s.shield > 0 else ("BARRIER" if s.guard <= 0 else "%ds" % ceil(s.guard))
	)
	text("Q   " + scan + "     E   " + barrier, 1236, 626, 15, cyan, face, 2)
	text(
		"TRACKING" if s.tracking else ("CRUISE" if s.cruise else "MANUAL"),
		1236,
		656,
		13,
		white,
		face,
		2
	)
	var help = "WASD  Fly     SPACE  Up     X  Down     SHIFT  Boost     R  Cruise     TAB  Chart     V  View     P  Pause"
	if s.mode != "roam":
		help = "J  Pulse     E  Barrier     Q  Scan     C  Track     R  Cruise     P  Pause"
	text(help, 640, 698, 14, white, face, 1)


func _draw():
	buttons.clear()
	if game.screen == "game":
		flight()
	else:
		menu()
