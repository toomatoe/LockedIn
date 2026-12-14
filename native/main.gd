extends Node3D
const Flight = preload("res://campaign.gd")
const Save = "user://meridian.json"
var world = preload("res://vault.gd").new()
var hud = preload("res://hud.gd").new()
var sound = preload("res://sound.gd").new()
var s = Flight.new()
var screen = "home"
var title = ""
var kicker = ""
var copy = ""
var rows = []
var profile = {}
var muted = false
var assist = false
var low = false
var visor = false
var preview = true
var diagnostic = false
var edges = {}
var notice = ""
var notice_time = 0.
var bank = 0.
var clock = 0.
var back_screen = "home"
var end_type = ""


func _ready():
	var args = OS.get_cmdline_user_args()
	diagnostic = "--verify" in args or "--capture" in args
	if not diagnostic and FileAccess.file_exists(Save):
		var data = JSON.parse_string(FileAccess.get_file_as_string(Save))
		if data is Dictionary:
			profile = data
	assist = profile.get("assist", false)
	muted = profile.get("muted", false)
	low = profile.get("low", false)
	add_child(world)
	world.build()
	world.fixtures(s)
	add_child(sound)
	sound.muted = muted or diagnostic
	var layer = CanvasLayer.new()
	add_child(layer)
	hud.game = self
	layer.add_child(hud)
	apply_quality()
	home()
	if "--verify" in args:
		var result = preload("res://check.gd").new().verify()
		if result != "" or world.wings.size() != 2 or not world.halo:
			push_error("Validation failed: " + result)
			get_tree().quit(1)
			return
		if not verify_flow():
			push_error("Failed menu and scene integration at " + screen)
			get_tree().quit(1)
			return
		print("CAMPAIGN_OK")
		get_tree().quit()
	elif "--capture" in args:
		await snap()
		begin(false)
		await snap()
		s.d.done = [0, 1, 2]
		s.d.modules = [0, 1, 2]
		s.pos = s.PORTS[3]
		s.interact()
		await snap()
		print("CAPTURE_OK")
		get_tree().quit()


func snap():
	await get_tree().create_timer(.45).timeout
	await RenderingServer.frame_post_draw
	var img = get_viewport().get_texture().get_image()
	img.resize(896, 504, Image.INTERPOLATE_LANCZOS)
	print("FRAME_IMG", Marshalls.raw_to_base64(img.save_jpg_to_buffer(.87)))


func apply_quality():
	get_viewport().msaa_3d = Viewport.MSAA_DISABLED if low else Viewport.MSAA_2X
	get_viewport().scaling_3d_scale = .72 if low else 1.
	world.sky.glow_enabled = not low


func save_progress():
	if preview or s.mode == "won":
		return
	profile.slot = s.d.duplicate(true)
	write()


func write():
	profile.muted = muted
	profile.assist = assist
	profile.low = low
	if diagnostic:
		return
	var file = FileAccess.open(Save, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify(profile))
	else:
		message("Storage unavailable. Progress will only last this session.")


func _notification(what):
	if what == NOTIFICATION_WM_CLOSE_REQUEST and screen == "game":
		save_progress()
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT and screen == "game" and not diagnostic:
		pause()


func message(msg):
	notice = msg
	notice_time = 3.6


func show_page(id, sub, heading, body, actions):
	screen = id
	kicker = sub
	title = heading
	copy = body
	rows = actions
	edges.clear()
	hud.focus = -1
	hud.buttons.clear()
	hud.queue_redraw()
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func home():
	preview = true
	visor = false
	s = Flight.new()
	s.pos = Vector3(0, 666, 347)
	s.yaw = 0
	var actions = [
		["NEW CAMPAIGN", "new"], ["FLIGHT MANUAL", "settings"], ["QUIT TO DESKTOP", "quit"]
	]
	if profile.has("slot"):
		actions.push_front(["CONTINUE FLIGHT", "continue"])
	show_page(
		"home",
		"MERIDIAN    /    IV",
		"Hollow Sun",
		"A city sealed inside a star engine.\nThree districts calling for help.\nOne giant standing between you and daylight.",
		actions
	)


func begin(resume):
	preview = false
	s = Flight.new()
	if resume:
		s.restore(profile.slot)
	s.assist = assist
	s.event.connect(on_event)
	if s.d.done.size() > s.d.modules.size():
		modules()
		return
	play()
	save_progress()
	message("Tab opens the chart. Right-drag to look. R engages cruise.")


func play():
	screen = "game"
	edges.clear()
	hud.buttons.clear()
	hud.queue_redraw()


func pause():
	save_progress()
	sound.silence()
	paused()


func paused():
	show_page(
		"pause",
		"SUSPENDED    /    " + hud.clock(s),
		"Paused",
		(
			"%d units disabled    /    %d recoveries\nCompleted districts, seals, mirror settings and phases are saved.\nAn unfinished escort restarts at the dock."
			% [s.d.kills, s.d.deaths]
		),
		[
			["RESUME", "play"],
			["FLIGHT CHART", "chart"],
			["PILOT GUIDE", "settings"],
			["RETURN TO LAST DOCK", "dock"],
			["SAVE AND EXIT", "home"]
		]
	)


func settings():
	show_page(
		"settings",
		"PILOT SYSTEMS",
		"Flight manual",
		"WASD to fly. Space climbs, X descends. Hold Shift to boost.\nRight-drag or use arrows to turn. V switches to visor view.\nTab opens the chart. R cruises. F links to a site or repairs the barge.\n\nHold left mouse or J to pulse. C tracks the nearest threat.\nQ scans and stuns. E raises a barrier. P or Esc pauses.\nAssist reduces incoming damage. F11 switches fullscreen.",
		[
			["BACK", "back"],
			["ASSIST    /    " + ("ON" if assist else "OFF"), "assist"],
			["RESOLUTION    /    " + ("LOW" if low else "FULL"), "quality"]
		]
	)


func chart():
	var actions = []
	if s.mode == "roam":
		for i in s.available():
			var label = [
				"Protect a civilian barge",
				"Realign the three mirror banks",
				"Capture three forge seals",
				"Overload the guardian"
			][i]
			actions.append(
				[
					(
						s.DISTRICTS[i]
						+ "   /   "
						+ label
						+ "   ·   %d m" % s.pos.distance_to(s.PORTS[i])
					),
					"go" + str(i)
				]
			)
		var best = INF
		var idx = -1
		for i in 5:
			var dist = s.pos.distance_to(s.relics[i])
			if not s.d.records.has(i) and dist < best:
				best = dist
				idx = i
		if idx >= 0:
			actions.append(
				[
					"Nearest recorder    /    Recover a lost voice    ·    %d m" % best,
					"go" + str(idx + 4)
				]
			)
	if s.d.records.size() > 0:
		actions.append(["RECORDINGS", "archive"])
	actions.append(["BACK", "back"])
	show_page(
		"chart",
		"%d / 3 DISTRICTS    +    %d / 5 RECORDERS" % [s.d.done.size(), s.d.records.size()],
		"Flight chart",
		(
			"Choose a destination. Manual flight cancels cruise."
			if s.mode == "roam"
			else "Finish the mission or return to the dock to change destinations."
		),
		actions
	)


func puzzle():
	var actions = []
	for i in s.d.dial.size():
		actions.append(
			[
				"MIRROR 0%d      /      " % (i + 1) + ["UP", "RIGHT", "DOWN", "LEFT"][s.d.dial[i]],
				"dial" + str(i)
			]
		)
	actions.append(["RESET BANK", "reset"])
	actions.append(["DISCONNECT", "play"])
	show_page(
		"puzzle",
		"MIRROR CHOIR    /    BANK 0%d" % (s.d.bank + 1),
		"Direct the light",
		"Point every mirror up. Each press turns two neighbors clockwise.\nThe last mirror turns with the first when you press the last one.",
		actions
	)


func modules():
	var options = []
	for i in 4:
		if not s.d.modules.has(i):
			options.append(
				[
					(
						s.MODULES[i]
						+ "    /    "
						+ [
							"45% more pulse damage",
							"+55 hull and passive repair",
							"Faster boost and barrier recovery",
							"+80 m range and longer stun"
						][i]
					),
					"mod" + str(i)
				]
			)
	show_page(
		"upgrade",
		"DISTRICT ONLINE",
		"Install module",
		"Choose a permanent upgrade for this campaign.",
		options
	)


func choose(a):
	sound.play("tone", 1.5)
	match a:
		"play":
			play()
		"new":
			if profile.has("slot"):
				show_page(
					"confirm",
					"NEW CAMPAIGN",
					"Start over?",
					"This replaces your current flight.",
					[["KEEP PROGRESS", "home"], ["START OVER", "restart"]]
				)
			else:
				begin(false)
		"restart":
			begin(false)
		"continue":
			begin(true)
		"home":
			home()
		"quit":
			get_tree().quit()
		"chart":
			back_screen = screen
			chart()
		"settings":
			back_screen = screen
			settings()
		"quality":
			low = not low
			apply_quality()
			write()
			settings()
		"assist":
			assist = not assist
			s.assist = assist
			write()
			settings()
		"back":
			if back_screen == "pause":
				paused()
			elif back_screen == "home":
				home()
			else:
				play()
		"dock":
			s.reset()
			play()
		"retry":
			s.cruise = true
			play()
		"archive":
			var body = ""
			for i in s.d.records:
				body += "0%d  " % (i + 1) + s.RECORDS[i] + "\n\n"
			show_page("records", "MEMORY BANK", "Lost voices", body, [["BACK", "chartback"]])
		"chartback":
			chart()
		"reset":
			s.d.dial = s.BANKS[s.d.bank].duplicate()
			save_progress()
			puzzle()
		"open", "choir":
			profile.erase("slot")
			profile.best = minf(s.d.time, profile.get("best", INF))
			s.d.ending = a
			write()
			sound.play("swell")
			show_page(
				"ending",
				"COMMUNION" if a == "choir" else "RELEASE",
				"The city remembers" if a == "choir" else "Open sky",
				(
					(
						"Five voices awaken the Warden. A second city answers from beyond the storm."
						if a == "choir"
						else "The Warden falls silent. Daylight washes through the vault."
					)
					+ "\n\n"
					+ hud.clock(s)
					+ (
						"     /     %d disabled     /     %d recoveries     /     %d voices"
						% [s.d.kills, s.d.deaths, s.d.records.size()]
					)
				),
				[["RETURN TO TITLE", "home"], ["FLY AGAIN", "restart"]]
			)
		_:
			if a.begins_with("go"):
				s.selected = int(a.substr(2))
				s.cruise = true
				s.tracking = false
				play()
			elif a.begins_with("mod"):
				s.install(int(a.substr(3)))
				play()
				message("Module online. Choose your next destination with Tab.")
			elif a.begins_with("dial"):
				s.rotate_dial(int(a.substr(4)))
				if screen == "puzzle":
					puzzle()


func on_event(kind, data):
	match kind:
		"puzzle":
			puzzle()
		"module":
			save_progress()
			sound.play("swell")
			modules()
		"tune", "install", "seal", "record", "phase":
			save_progress()
			sound.play("ping")
			if kind == "seal":
				message("Seal captured. Cruise to the next field with R.")
			if kind == "record":
				message(s.RECORDS[data])
			if kind == "phase":
				message(
					[
						"Break the three locks",
						"Clear the summoned guard",
						"Reflect the gaze with E to expose the eye"
					][data]
				)
		"pack":
			message("Interceptors inbound   /   Wave %d of 3" % data)
		"fire":
			sound.play("pulse")
		"repair":
			message("Hull repaired")
		"scan", "ward", "reflect":
			sound.play("ping")
		"hurt", "burst":
			sound.play("impact")
		"wave", "link":
			sound.play("swell")
		"down":
			save_progress()
			show_page(
				"down",
				"EMERGENCY RECOVERY",
				"Link lost",
				(
					"The barge lost power. Use F to repair it."
					if data
					else "Suit recovered. Your captured seals and completed phases are intact."
				),
				[["REDEPLOY", "retry"], ["SAVE AND EXIT", "home"]]
			)
		"won":
			var actions = [["OPEN THE VAULT", "open"]]
			if s.d.records.size() == 5:
				actions.append(["RESTORE THE WARDEN", "choir"])
			show_page(
				"choice",
				"CROWN LINK RESTORED",
				"The last command",
				(
					"Restore the guardian or open the vault."
					if actions.size() == 2
					else "All five recorders would unlock a second command."
				),
				actions
			)


func _input(e):
	if diagnostic:
		return
	if e is InputEventMouseMotion:
		hud.cursor = e.position
		if screen == "game" and Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
			s.cruise = false
			s.tracking = false
			s.yaw += e.relative.x * .004
			s.pitch = clampf(s.pitch - e.relative.y * .004, -1.21, 1.21)
	if e is InputEventMouseButton:
		if e.button_index == MOUSE_BUTTON_RIGHT and screen == "game":
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if e.pressed else Input.MOUSE_MODE_VISIBLE
		elif e.pressed and e.button_index == MOUSE_BUTTON_LEFT and screen != "game":
			for b in hud.buttons:
				if b[0].has_point(e.position):
					choose(b[1])
					return
	if not e is InputEventKey or not e.pressed or e.echo:
		return
	var k = e.keycode
	if k == KEY_F11:
		var window = get_window()
		window.mode = (
			Window.MODE_FULLSCREEN
			if window.mode != Window.MODE_FULLSCREEN
			else Window.MODE_WINDOWED
		)
		return
	if k == KEY_M:
		muted = not muted
		sound.muted = muted
		sound.silence()
		write()
		return
	if screen != "game":
		if (
			k == KEY_ESCAPE
			or (k == KEY_TAB and screen == "chart")
			or (k == KEY_P and screen == "pause")
		):
			match screen:
				"pause", "puzzle":
					play()
				"chart", "settings":
					choose("back")
				"records":
					chart()
				"confirm":
					home()
			return
		if k in [KEY_TAB, KEY_DOWN, KEY_UP] and rows.size() > 0:
			hud.cursor = Vector2(-10, -10)
			hud.focus = posmod(hud.focus + (-1 if k == KEY_UP else 1), rows.size())
		if k in [KEY_ENTER, KEY_KP_ENTER] and rows.size() > 0:
			choose(rows[maxi(0, hud.focus)][1])
		return
	match k:
		KEY_ESCAPE, KEY_P:
			pause()
		KEY_TAB:
			choose("chart")
		KEY_R:
			s.cruise = not s.cruise
			s.tracking = false
		KEY_C:
			s.tracking = not s.tracking
			s.cruise = false
		KEY_V:
			visor = not visor
		KEY_F:
			edges.use = true
		KEY_E:
			edges.barrier = true
		KEY_Q:
			edges.scan = true


func axis(a, b):
	return int(Input.is_key_pressed(a)) - int(Input.is_key_pressed(b))


func _physics_process(dt):
	if screen != "game" or diagnostic:
		return
	var x = axis(KEY_D, KEY_A)
	var f = axis(KEY_W, KEY_S)
	var y = axis(KEY_SPACE, KEY_X)
	var turn = axis(KEY_RIGHT, KEY_LEFT)
	var tilt = axis(KEY_UP, KEY_DOWN)
	if x or y or f:
		s.cruise = false
	if turn or tilt:
		s.cruise = false
		s.tracking = false
		s.yaw += turn * dt * 2.31
		s.pitch = clampf(s.pitch + tilt * dt * 1.65, -1.21, 1.21)
	if s.cruise or s.tracking:
		var b = s.objective() if s.tracking or s.mode == "escort" else s.guide()
		if s.tracking and not s.target.is_empty():
			b = s.target.p
		var crown = s.tracking and s.mode == "boss" and s.d.phase == 0
		if crown:
			b = s.eye()
		var v = b - s.pos
		if v.length() > 5:
			s.yaw = lerp_angle(s.yaw, atan2(v.x, -v.z), 1 - exp(-6 * dt))
			s.pitch = lerpf(
				s.pitch,
				clampf(asin(v.normalized().y) + (.062 if crown else 0.), -.94, .94),
				1 - exp(-6 * dt)
			)
	bank = lerpf(bank, float(x), 1. - exp(-dt * 6))
	edges.dir = Vector3(x * cos(s.yaw) + f * sin(s.yaw), y, x * sin(s.yaw) - f * cos(s.yaw))
	edges.fire = Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) or Input.is_key_pressed(KEY_J)
	edges.boost = Input.is_key_pressed(KEY_SHIFT)
	s.assist = assist
	s.step(dt, edges)
	edges.clear()


func _process(dt):
	if screen == "game" or preview or screen == "ending":
		clock += dt
		if screen == "game":
			notice_time -= dt
			sound.music(dt, s.mode == "boss")
		if screen == "ending":
			s.end_time += dt
	world.update(s, clock, dt, preview, visor, bank)
	hud.queue_redraw()


func verify_flow():
	choose("new")
	choose("chart")
	choose("go1")
	if screen != "game" or not s.cruise or s.selected != 1:
		return false
	s.pos = s.PORTS[1]
	s.interact()
	if screen != "puzzle":
		return false
	for i in [0, 1, 1, 0, 2, 2, 0, 2, 2, 2, 3, 3, 4]:
		choose("dial" + str(i))
	if screen != "upgrade":
		return false
	choose("mod0")
	pause()
	choose("home")
	profile = JSON.parse_string(JSON.stringify(profile))
	choose("continue")
	if screen != "game" or s.d.modules != [0] or s.d.done != [1]:
		return false
	s.pos = s.PORTS[0]
	s.interact()
	s.step(.016)
	world.update(s, 1, .016, false, false, 0)
	if s.mode != "escort":
		return false
	s.reset()
	s.d.done = [0, 1, 2]
	s.d.phase = 2
	s.pos = s.PORTS[3]
	s.interact()
	s.gaze = 1.
	world.update(s, 2, .016, false, false, 0)
	return s.mode == "boss" and world.beam.visible
