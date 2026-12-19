# -*- coding: windows-1251 -*-
import random

import websockets
from classes.Objects import *

server = Server()
dyra = System("dyra", 2e+30, "D1RA")

Planet(dyra, 2e+30, "data/images/солнце.png", (0, 0, 0), (0, 0, 0), (14e+8/WorldConstants.ln_coef, 14e+8/WorldConstants.ln_coef))
Planet(dyra, 6e+24, "data/images/планета_1.png", (150e+9/WorldConstants.ln_coef, 0, 0), (0, 30e+3/WorldConstants.ln_coef, 0), (14e+6/WorldConstants.ln_coef, 14e+6/WorldConstants.ln_coef))
Planet(dyra, 6e+24, "data/images/планета_2.png", (1500e+9/WorldConstants.ln_coef, 0, 0), (0, 7e+3/WorldConstants.ln_coef, 0), (12e+6/WorldConstants.ln_coef, 24e+6/WorldConstants.ln_coef))


async def new_type_response(serv, data, ws):
    serv.clients[ws] = Client(ws, Ship(dyra, 1e+10, random.choice(
        [r"data/images/корабль.png",
         r"data/images/kolymaga2_ship.png"]),
        ((152e+9 + random.random() * 0.2e+9 - 0.1e+9) / WorldConstants.ln_coef, (random.random() * 0.2e+9 - 0.1e+9) / WorldConstants.ln_coef, 0),
                                       (0, 0, 0), (5000, 5000)
    ))
    await ws.send(str(BaseMessage("Coords", {"planets": list(map(lambda a: a.__dict__, filter(lambda a: a.__class__ == Planet, dyra.objects))),
                                         "ships": list(map(lambda a: a.__dict__, filter(lambda a: a.__class__ == Ship, dyra.objects))),
                                         "self": serv.clients[ws].obj.__dict__}).mess))


async def update_type_response(serv, data, ws):
    client = serv.clients[ws]
    client.modules(data['modules'])
    await ws.send(str(BaseMessage("Coords", {
        "planets": list(map(lambda a: a.__dict__, filter(lambda a: a.__class__ == Planet, dyra.objects))),
        "ships": list(map(lambda a: a.__dict__, filter(lambda a: a.__class__ == Ship, dyra.objects))),
        "self": serv.clients[ws].obj.__dict__}).mess))


server.connect("New", new_type_response)
server.connect("Update", update_type_response)

# asyncio.run(server.start("localhost", 443))
asyncio.run(server.start("localhost", 8080))

