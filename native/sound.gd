extends Node
var clips = {}
var players = []
var beat = 0
var wait = 0.
var muted = false


func make(tag, frequency, duration, end_frequency, amp = 1., noise = 0.):
	var wav = AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = 22050
	var samples = PackedByteArray()
	var n = int(duration * wav.mix_rate)
	samples.resize(n * 2)
	var phase = 0.
	var dust = 0.
	for i in n:
		var u = i / float(n)
		var env = minf(1, u * 20) * pow(1. - u, 2.7)
		phase += TAU * lerpf(frequency, end_frequency, u) / wav.mix_rate
		dust = lerpf(dust, randf_range(-1., 1.), .19)
		var sample = (sin(phase) + .26 * sin(phase * 2.003) + noise * dust) * env
		samples.encode_s16(i * 2, int(clampf(sample * amp, -1, 1) * 26500))
	wav.data = samples
	clips[tag] = wav


func _ready():
	for i in 12:
		var o = AudioStreamPlayer.new()
		add_child(o)
		players.append(o)
	make("chord", 110, 3.4, 110, .18, .15)
	make("tone", 440, 1.45, 439, .10)
	make("pulse", 680, .16, 117, .22)
	make("impact", 133, .5, 22, .53, 2.)
	make("ping", 260, .56, 820, .24)
	make("swell", 68, 1.67, 147, .31, .37)


func play(tag, pitch = 1.):
	if muted:
		return
	for o in players:
		if not o.playing:
			o.stream = clips[tag]
			o.pitch_scale = pitch
			o.play()
			break


func silence():
	for o in players:
		o.stop()


func music(dt, battle):
	if muted:
		return
	wait -= dt
	if wait > 0:
		return
	var chord = [1., .75, 1.189, .891][int(beat / 8.) % 4]
	if beat % 8 == 0:
		play("chord", chord * .5)
		play("chord", chord * 1.5)
	if beat % 2 == 0 or battle:
		play("tone", chord * [1., 1.5, 2., 1.5, .75, 1., 1.5, 2.][beat % 8])
	wait = .31 if battle else .53
	beat += 1
