extends SceneTree


func _init():
	var output = FileAccess.open("../dist/Godot-notices.txt", FileAccess.WRITE)
	output.store_string(Engine.get_license_text() + "\n")
	for entry in Engine.get_copyright_info():
		output.store_line(entry.name)
		for component in entry.parts:
			output.store_line(str(component.copyright) + " " + component.license)
	var terms = Engine.get_license_info()
	for k in terms:
		output.store_line(k + "\n" + terms[k])
	output.close()
	quit()
