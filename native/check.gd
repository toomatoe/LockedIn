extends RefCounted
const Flight = preload("res://campaign.gd")
const DT = 1. / 90.


func travel(s, i):
	s.selected = i
	s.cruise = true
	for j in 5400:
		s.step(DT)
		if i >= 4:
			if s.d.records.has(i - 4):
				return true
		elif s.dock() == i:
			return true
	return false


func district(s, i):
	if not travel(s, i):
		return false
	s.interact()
	if i == 1:
		for j in [0, 1, 1, 0, 2, 2, 0, 2, 2, 2, 3, 3, 4]:
			s.rotate_dial(j)
	for j in 8100:
		if s.d.done.has(i):
			break
		s.cruise = true
		s.step(
			DT,
			{
				"fire": true,
				"scan": not s.enemies.is_empty(),
				"barrier": true,
				"use": s.integrity < 90
			}
		)
		if s.d.deaths > 0:
			return false
	if not s.d.done.has(i):
		return false
	s.install(i)
	return true


func verify():
	for order in [[0, 1, 2], [1, 0, 2], [0, 2, 1], [1, 2, 0], [2, 1, 0], [2, 0, 1]]:
		var s = Flight.new()
		if order == [0, 1, 2]:
			for i in 5:
				if not travel(s, i + 4):
					return "recorder " + str(i)
		for i in order:
			if not district(s, i):
				return "district " + str(i) + " " + str(s.d)
			var saved = JSON.parse_string(JSON.stringify(s.d))
			s = Flight.new()
			s.restore(saved)
		if not travel(s, 3):
			return "crown cruise"
		s.interact()
		var reflected = false
		for j in 9000:
			s.cruise = true
			s.step(DT, {"fire": true, "scan": true, "barrier": s.d.phase != 2 or s.gaze < 1.4})
			if s.exposed > 0:
				reflected = true
			if s.mode == "won":
				break
		if not reflected or s.mode != "won" or s.d.deaths > 0:
			return "warden " + str(s.d)
		print(
			"Route ",
			order,
			" finished, ",
			s.d.kills,
			" disabled, ",
			s.d.records.size(),
			" recorders"
		)
	return ""
