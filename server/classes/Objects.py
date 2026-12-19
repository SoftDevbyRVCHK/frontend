import asyncio

import websockets
import json

from math import *


class WorldConstants:
    SECOND = 1
    MINUTE = 60 * SECOND
    HOUR = 60 * MINUTE
    DAY = 24 * HOUR
    WEEK = 7 * DAY
    MONTH = 30 * DAY
    YEAR = 12 * MONTH

    ISS_ORBIT = 420000
    AE = 150e+9

    EARTH_MASS = 6e+24
    SOLAR_MASS = 2e+30

    G = 6.67e-11

    tm_coef = MONTH / HOUR
    ln_coef = ISS_ORBIT / 100
    dst_coef = ln_coef ** 3 / G


class Object:
    ids = 0

    def __init__(self, system, mass, img, pos, spd, imsize):
        self.id = Object.ids
        self.mass = mass
        self.image = img
        self.x, self.y, self.angle = pos
        self.x, self.y, self.angle = pos
        self.vx, self.vy, self.w = spd
        self.width, self.height = imsize
        Object.ids += 1
        system.objects += [self]

    def update(self, dt):
        self.x += self.vx * dt
        self.y += self.vy * dt
        self.angle += self.w * dt

    def rotate(self, ang):
        self.angle += ang

    def gravity(self, other, dt):
        dst = ((self.x - other.x) ** 2 + (self.y - other.y) ** 2) ** 1.5 * WorldConstants.dst_coef
        if dst > 0:
            self.vx += other.mass * (other.x-self.x) / dst * dt
            self.vy += other.mass * (other.y-self.y) / dst * dt


class Ship(Object): pass
class Planet(Object): pass
class Bullet(Object): pass


class System:
    systems = []

    def __init__(self, sid, smass, sname):
        self.id = sid
        self.system_mass = smass
        self.tm_delay = 0
        self.name = sname
        self.objects = []
        System.systems += [self]
        
    def update(self, dt):
        for obj in self.objects:
            obj.update(dt)
        for obj in self.objects:
            for obj2 in self.objects:
                obj.gravity(obj2, dt)

    def __dict__(self):
        return {"id": self.id, "name": self.name,
                "system_mass": self.system_mass, "objects": list(map(dict, self.objects))}

    def __str__(self):
        return f"System {self.name}"


class Client:
    def __init__(self, ws, obj):
        self.ws = ws
        self.last_mes = {}
        self.obj = obj

    def modules(self, modules):
        for mod in modules:
            if mod["type"] == 'Engine':
                pos = mod['pos']
                ang = mod['pos'][2]
                if ang == 0:
                    self.obj.vy += 10 * mod['power']
                elif ang == 90:
                    self.obj.vx -= 10 * mod['power']
                elif ang == 180:
                    self.obj.vy -= 10 * mod['power']
                else:
                    self.obj.vx += 10 * mod['power']

                ang1 = atan2(pos[1], pos[0])
                power = -10 * sin((180-ang1+ang)/180*pi) / 0.5 / self.obj.mass
                self.obj.w += power

    def message(self):
        return {}

    async def update(self, imperative=False):
        if self.message() != self.last_mes or imperative:
            await self.ws.send()


class Server:
    def __init__(self):
        self.server = ''
        self.connects = {}
        self.clients = {}
        self.active = True
        # asyncio.run(self.start(host, port))

    async def start(self, host, port):
        self.server = await websockets.serve(self.handler, host, port)
        asyncio.create_task(self.update())
        await self.server.wait_closed()

    async def handler(self, websocket):
        if not self.active:
            return
        async for message in websocket:
            message = json.loads(message)
            tp, dt = message["type"], message["data"]
            if tp in self.connects:
                await self.connects[tp](self, dt, websocket)

    async def update(self):
        while True:
            for syst in System.systems:
                syst.update(0.1)
            await asyncio.sleep(0.1)

    async def clientupdate(self):
        for client in self.clients:
            client.update(True)
        await asyncio.sleep(5)

    def connect(self, tp, func):
        self.connects[tp] = func

    def disconnect(self, tp):
        if tp in self.connects:
            self.connects.pop(tp)

    def pause(self):
        self.active = not self.active


class BaseMessage:
    def __init__(self, type, data):
        self.mess = {"type": type, "data": data}