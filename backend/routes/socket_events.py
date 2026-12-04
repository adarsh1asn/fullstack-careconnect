from flask_socketio import emit, join_room, leave_room
from extensions import socketio
from datetime import datetime

@socketio.on("join_request_room")
def on_join_request_room(data):
    req_id = data.get("req_id")
    if req_id:
        room = f"request_{req_id}"
        join_room(room)
        emit("joined_room", {"room": room, "msg": f"Joined room {room}"}, to=room)

@socketio.on("leave_request_room")
def on_leave_request_room(data):
    req_id = data.get("req_id")
    if req_id:
        room = f"request_{req_id}"
        leave_room(room)

@socketio.on("update_location")
def on_update_location(data):
    req_id = data.get("req_id")
    lat = data.get("lat")
    lng = data.get("lng")
    
    if req_id and lat is not None and lng is not None:
        room = f"request_{req_id}"
        emit("location_update", {
            "req_id": req_id,
            "lat": lat,
            "lng": lng,
            "timestamp": datetime.utcnow().isoformat()
        }, to=room)
