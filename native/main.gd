extends Node3D
const Vault=preload("res://vault.gd")
var world=Vault.new()
func _ready():
 add_child(world)
 world.build()
 world.boss.rotation.y=0
 world.pilot.position=Vector3(0,666,347)
 world.cam.position=Vector3(-1.3,670,364)
 world.cam.look_at(Vector3(-10,670,330))
 world.cam.fov=53
 if "--verify" in OS.get_cmdline_user_args():
  if world.wings.size()==2 and world.halo!=null:print("CAMPAIGN_OK")
  get_tree().quit()
 if "--capture" in OS.get_cmdline_user_args():
  await get_tree().create_timer(1.).timeout
  var img=get_viewport().get_texture().get_image()
  img.resize(800,450)
  print("FRAME_IMG",Marshalls.raw_to_base64(img.save_jpg_to_buffer(.87)))
  print("CAPTURE_OK")
  get_tree().quit()
