extends RefCounted

signal event(kind, payload)
const PORTS = [
	Vector3(-216, 168, 226), Vector3(286, 344, 64), Vector3(-28, 478, -287), Vector3(0, 670, 263)
]
const DISTRICTS = ["The Lifeline", "Mirror Choir", "Black Foundry", "Crown Chamber"]
const BANKS = [[3, 1, 2], [3, 3, 2, 2], [2, 3, 1, 3, 1]]
const MODULES = ["Arc amplifier", "Regrowth", "Phase drive", "Resonator"]
const RECORDS = [
	"The engineers built a second sky. The original was still blue.",
	"The first pilots called this place the Well. No one ever saw the bottom.",
	"The city sealed its doors to keep the storms out. Then someone lost the override.",
	"We gave the Warden one order. Keep the city alive. We forgot to tell it about the people.",
	"The second key was never a machine. It was the chorus of the five flight recorders."
]
var relics = [
	polar(354, 119, 1.78),
	polar(354, 320, -1.78),
	polar(354, 421, 2.45),
	polar(354, 533, -.57),
	polar(354, 701, -2.11)
]
var fields = [polar(274, 475, 3.24), polar(296, 514, 3.76), polar(280, 548, 2.79)]
var d = {
	"done": [],
	"modules": [],
	"records": [],
	"seals": 0,
	"bank": 0,
	"dial": BANKS[0].duplicate(),
	"phase": 0,
	"deaths": 0,
	"time": 0.,
	"kills": 0,
	"dock": -1
}
var mode = "roam"
var selected = 0
var pos = Vector3(0, 232, 362)
var velocity = Vector3.ZERO
var yaw = -.88
var pitch = .12
var hull = 100.
var fuel = 100.
var exhausted = false
var boosting = false
var cruise = false
var tracking = false
var assist = false
var t = 0.
var guard = 0.
var shield = 0.
var scan = 0.
var damage_time = 0.
var cooldown = 0.
var escort = 0.
var ship = PORTS[0]
var integrity = 100.
var wave_index = 0
var hold = 0.
var enemies = []
var bolts = []
var locks = []
var waves = []
var target = {}
var trace = Vector3.ZERO
var trace_time = 0.
var gaze = 5.
var exposed = 0.
var burst = 1.
var shock = 5.
var summon = 10.
var heading = 0.
var seq = 0
var end_time = 0.


func polar(r, h, a):
	return Vector3(sin(a) * r, h, cos(a) * r)


func radius(p):
	return Vector2(p.x, p.z).length()


func bearing(p):
	return atan2(p.x, p.z)


func barge(u):
	return polar(313, 168 + 94 * u, -.76 - 1.82 * u)


func eye():
	return polar(82, 670, heading)


func max_hull():
	return 155. if d.modules.has(1) else 100.


func reach():
	return 300. if d.modules.has(3) else 220.


func available():
	if d.done.size() == 3:
		return [3]
	return [0, 1, 2].filter(func(i): return not d.done.has(i))


func dock():
	if mode != "roam":
		return -1
	for i in available():
		if pos.distance_to(PORTS[i]) < 40:
			return i
	return -1


func restore(data):
	d = data.duplicate(true)
	# JSON parses numbers as doubles; normalize all indices and IDs.
	for k in ["bank", "phase", "dock", "seals", "kills", "deaths"]:
		d[k] = int(d[k])
	for k in ["done", "modules", "records", "dial"]:
		for i in d[k].size():
			d[k][i] = int(d[k][i])
	reset()


func reset():
	mode = "roam"
	pos = PORTS[d.dock] if d.dock >= 0 else Vector3(0, 232, 362)
	yaw = -bearing(pos) if d.dock >= 0 else -.88
	pitch = .12
	velocity = Vector3.ZERO
	selected = available()[0]
	cruise = false
	tracking = false
	hull = max_hull()
	integrity = 100.
	fuel = 100.
	exhausted = false
	boosting = false
	guard = 0.
	shield = 0.
	scan = 0.
	damage_time = 0.
	cooldown = 0.
	trace_time = 0.
	hold = 0.
	escort = 0.
	wave_index = 0
	clear_threats()


func clear_threats():
	enemies.clear()
	locks.clear()
	bolts.clear()
	waves.clear()
	target = {}


func confine(p):
	var r = radius(p)
	if r < .01:
		return Vector3(0, clampf(p.y, 55, 794), 189)
	return polar(clampf(r, 189, 399), clampf(p.y, 55, 794), bearing(p))


func objective():
	if mode == "escort":
		return ship
	if mode == "forge":
		return fields[d.seals]
	if mode == "boss":
		if not target.is_empty():
			return target.p
		if not locks.is_empty():
			return locks[0].p
		if not enemies.is_empty():
			return enemies[0].p
		return eye()
	if selected >= 4:
		return relics[selected - 4]
	return PORTS[selected]


func guide():
	var b = objective()
	if mode == "escort":
		b = barge(maxf(0, escort - .057)) + polar(32, 19, bearing(ship))
	if mode == "roam" and selected < 4:
		b += polar(22, 0, bearing(b))
	if mode == "boss" and d.phase != 1:
		b = polar(221, b.y, bearing(pos))
	var diff = wrapf(bearing(b) - bearing(pos), -PI, PI)
	if absf(diff) > 1.1 and radius(b) > 110:
		return polar(maxf(220, radius(pos)), b.y, bearing(pos) + signf(diff) * .77)
	return b


func interact():
	if mode == "escort":
		if pos.distance_to(ship) < 65 and fuel >= 25 and integrity < 100:
			integrity = minf(100, integrity + 32)
			fuel -= 25
			event.emit("repair", null)
		return
	var i = dock()
	if i < 0:
		return
	selected = i
	if i == 1:
		event.emit("puzzle", null)
		return
	cruise = i == 0
	tracking = not cruise
	if i == 0:
		mode = "escort"
		ship = barge(0)
		wave_index = 0
		escort = 0
		integrity = 100.
	elif i == 2:
		mode = "forge"
		hold = 0
		spawn(3, objective())
	else:
		mode = "boss"
		heading = bearing(pos)
		yaw = -heading
		pitch = .06
		begin_phase()
	event.emit("link", i)


func rotate_dial(i):
	if dock() != 1 or i < 0 or i >= d.dial.size():
		return
	for j in [i, (i + 1) % d.dial.size()]:
		d.dial[j] = (d.dial[j] + 1) % 4
	if d.dial.all(func(x): return x == 0):
		if d.bank == 2:
			complete(1)
			return
		d.bank += 1
		d.dial = BANKS[d.bank].duplicate()
	event.emit("tune", null)


func complete(i):
	if d.done.has(i):
		return
	d.done.append(i)
	d.dock = i
	mode = "roam"
	clear_threats()
	cruise = false
	tracking = false
	selected = available()[0]
	hull = max_hull()
	event.emit("module", i)


func install(i):
	if i >= 0 and i < 4 and not d.modules.has(i) and d.modules.size() < d.done.size():
		d.modules.append(i)
		hull = max_hull()
		event.emit("install", i)


func spawn(count, center):
	for i in count:
		seq += 1
		var point = confine(center + polar(68, (i % 3 - 1) * 19, i * TAU / count + seq * .16))
		enemies.append(
			{
				"id": seq,
				"p": point,
				"hp": 74. if i == 2 else 44.,
				"heavy": i == 2,
				"cd": 1.6 + i * .62,
				"stun": 0.,
				"lock": false
			}
		)


func begin_phase():
	clear_threats()
	shock = 5.
	burst = 1.7
	summon = 10.
	gaze = 4.
	exposed = 0.
	if d.phase == 1:
		spawn(6, polar(221, 667, heading))
	else:
		var points = (
			[Vector2(-65, 14), Vector2(65, 14), Vector2(0, 78)] if d.phase == 0 else [Vector2.ZERO]
		)
		for offset in points:
			locks.append(
				{
					"p": eye() + polar(offset.x, offset.y, heading + PI / 2),
					"hp": 132. if d.phase == 0 else 600.,
					"offset": offset,
					"lock": true
				}
			)
	event.emit("phase", d.phase)


func damage(n):
	if shield > 0 or damage_time > 3.65:
		return
	hull = maxf(0, hull - n * (.42 if assist else 1.))
	damage_time = 4.
	event.emit("hurt", null)


func bolt(origin, dest, power, speed, at_ship = false):
	bolts.append(
		{
			"p": origin,
			"v": (dest - origin).normalized() * speed,
			"power": power,
			"ship": at_ship,
			"life": 6.
		}
	)


func warden(dt):
	heading += clampf(wrapf(bearing(pos) - heading, -PI, PI), -dt * .85, dt * .85)
	for l in locks:
		l.p = eye() + polar(l.offset.x, l.offset.y, heading + PI / 2)
	if d.phase == 2:
		gaze -= dt
		exposed -= dt
		if gaze <= 0:
			if shield > 0:
				exposed = 5.8
				event.emit("reflect", null)
			else:
				damage_time = 0
				damage(35)
				event.emit("miss", null)
			gaze = 9.
	shock -= dt
	burst -= dt
	summon -= dt
	if shock <= 0:
		waves.append({"r": 73., "used": false})
		shock = 7. - d.phase
		event.emit("wave", null)
	if burst <= 0:
		for i in [-1, 0, 1]:
			bolt(eye(), pos + polar(i * 26, 0, heading + PI / 2), 16, 85)
		burst = 2.65 - d.phase * .4
	if d.phase == 2 and summon <= 0 and enemies.size() < 3:
		spawn(3, pos)
		summon = 13.
	for w in waves:
		w.r += 85 * dt
		if not w.used and absf(radius(pos) - w.r) < 6:
			w.used = true
			if absf(pos.y - 670) < 40:
				damage(31)
	waves = waves.filter(func(w): return w.r < 420)
	if (enemies if d.phase == 1 else locks).is_empty():
		if d.phase == 2:
			mode = "won"
			clear_threats()
			event.emit("won", null)
		else:
			d.phase += 1
			hull = minf(hull + 42, max_hull())
			begin_phase()


func visible_path(a, b):
	var line = Vector2(b.x - a.x, b.z - a.z)
	var start = Vector2(a.x, a.z)
	return (
		(start + line * clampf(-start.dot(line) / maxf(.01, line.length_squared()), 0, 1)).length()
		> 105
	)


func fight(dt, k):
	cooldown -= dt
	shield -= dt
	guard -= dt
	scan -= dt
	damage_time -= dt
	trace_time -= dt
	if k.get("barrier") and guard <= 0:
		guard = 3.8 if d.modules.has(2) else 6.
		shield = 1.85
		event.emit("ward", null)
	if k.get("scan") and scan <= 0:
		scan = 8.
		for u in enemies:
			if pos.distance_to(u.p) < 158:
				u.stun = 4. if d.modules.has(3) else 1.6
				u.hp -= 13
		event.emit("scan", null)
	if mode == "boss":
		warden(dt)
		if mode == "won":
			return
	for u in enemies:
		u.stun -= dt
		if u.stun > 0:
			continue
		var hunt = mode == "escort" and u.id % 2 == 1
		var aim = ship if hunt else pos
		var destination = confine(
			(
				aim
				+ polar(
					70 if u.heavy else 49,
					sin(t * .8 + u.id) * 24,
					u.id * 2.37 + t * (.18 if u.heavy else .38)
				)
			)
		)
		u.p = u.p.lerp(destination, minf(1., dt * .85))
		u.cd -= dt
		if u.cd <= 0 and visible_path(u.p, aim):
			bolt(u.p, aim, 16 if u.heavy else 10, 50 if u.heavy else 64, hunt)
			u.cd = (2.9 if u.heavy else 2.3) + (u.id % 3) * .19
	target = {}
	var best = INF
	for u in enemies + locks:
		var dist = pos.distance_to(u.p)
		if dist > reach() or u.hp <= 0:
			continue
		if u.lock:
			if d.phase == 2 and exposed <= 0:
				continue
			if d.phase == 0 and absf(pos.y - u.p.y) > 39:
				continue
			dist *= .84
		elif not visible_path(pos, u.p):
			continue
		if dist < best:
			best = dist
			target = u
	if k.get("fire") and cooldown <= 0 and not target.is_empty():
		target.hp -= 11.6 if d.modules.has(0) else 8.
		cooldown = .165
		trace = target.p
		trace_time = .1
		event.emit("fire", null)
	for arr in [enemies, locks]:
		for i in range(arr.size() - 1, -1, -1):
			if arr[i].hp <= 0:
				d.kills += 1
				fuel = minf(100, fuel + 12)
				event.emit("burst", arr[i].p)
				arr.remove_at(i)
	for b in bolts:
		b.p += b.v * dt
		b.life -= dt
		if b.p.distance_to(pos) < (18 if shield > 0 else 5.5):
			damage(b.power)
			b.life = 0
		elif b.ship and b.p.distance_to(ship) < 9:
			integrity -= b.power * .72
			b.life = 0
	bolts = bolts.filter(func(b): return b.life > 0)


func step(dt, k = {}):
	if mode == "won":
		return
	d.time += dt
	t += dt
	var dir = k.get("dir", Vector3.ZERO)
	if cruise:
		var heading_to = guide() - pos
		dir = (heading_to * .064).limit_length()
		if heading_to.length() < 7 and mode != "escort":
			cruise = false
			if mode in ["boss", "forge"]:
				tracking = true
	if fuel < 1:
		exhausted = true
	if fuel >= 25:
		exhausted = false
	boosting = k.get("boost", false) and not exhausted and dir.length_squared() > .1
	fuel = clampf(fuel + dt * (-23 if boosting else (27 if d.modules.has(2) else 14)), 0, 100)
	velocity = velocity.lerp(dir.limit_length() * (102. if boosting else 42.), 1. - exp(-dt * 6))
	pos = confine(pos + velocity * dt)
	if damage_time <= 0 and d.modules.has(1):
		hull = minf(max_hull(), hull + 3 * dt)
	for i in relics.size():
		if not d.records.has(i) and pos.distance_to(relics[i]) < 25:
			d.records.append(i)
			if selected == i + 4:
				selected = available()[0]
				cruise = false
			hull = max_hull()
			event.emit("record", i)
	if k.get("use"):
		interact()
	if mode == "escort":
		if pos.distance_to(ship) < 103:
			escort = minf(1., escort + dt / 48)
		ship = barge(escort)
		var sep = pos - ship
		if sep.length() < 35:
			if sep.length() < 10:
				sep = guide() - ship
			sep = sep.normalized()
			pos = ship + sep * 35
			velocity -= sep * minf(0, velocity.dot(sep))
		if wave_index < 3 and escort >= [0, .34, .68][wave_index]:
			wave_index += 1
			spawn(wave_index + 1, ship)
			event.emit("pack", wave_index)
		if escort >= 1 and enemies.is_empty() and integrity > 0:
			complete(0)
	if mode == "forge":
		if pos.distance_to(objective()) < 38:
			hold += dt / 9
		if hold >= 1:
			d.seals += 1
			hold = 0
			if d.seals == 3:
				complete(2)
			else:
				spawn(3, objective())
				cruise = false
				tracking = false
				event.emit("seal", null)
	fight(dt, k)
	if mode != "won" and (hull <= 0 or integrity <= 0):
		d.deaths += 1
		event.emit("down", integrity <= 0)
		reset()
