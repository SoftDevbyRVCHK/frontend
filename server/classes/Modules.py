# -*- coding: windows-1251 -*-

class Module:
    def __init__(self):
        self.id = ""
        self.name = ""
        self.pos = (0, 0, 0)
        self.effects = []
        self.state = 0
        self.func = lambda: 0


class Effect:
    def __init__(self):
        self.lifetime = 0
        self.effect = {}




