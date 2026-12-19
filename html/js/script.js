//max_dist = 100ae = 15e+12
//scale = 1e+3/15e+12 = ~0.7e-10 ... 1 --> 1e-1 ... 1.5e+9

const field = document.getElementById("field");
field.setAttribute("viewBox", "0 0 " + window.screen.width + " " + (window.screen.height -125));
const connection = new WebSocket("ws://localhost:8080");

const planetLayer = d3.select("#PlanetsLayer");
const shipLayer = d3.select("#ShipsLayer");
const resourceLayer = d3.select("#resourses");
resourceLayer.attr("transform", "scale(0)")
const labelLayer = d3.select("#LabelLayer");
const orbitLayer = d3.select("#OrbitsLayer");
const interfaceLayer = d3.select("#InterfaceLayer");

const base64 = Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/");

canvas = {width: window.screen.width, height: window.screen.height -125, x: 0, y: 0, scale: 1}


center = "base";

//canvas.x = canvas.width/2;
//canvas.y = canvas.height /2;

//joystick_g = interfaceLayer.append("g").attr("id", "joystick")
//joystick_g.append("circle").attr("cx", canvas.width-100).attr("cy", canvas.height-100).attr("r", 90).attr("fill", "white").attr("stroke", "black")
//line = joystick_g.append("line")
//circle = joystick_g.append("circle").attr("cx", canvas.width-100).attr("cy", canvas.height-100).attr("r", 40)
//.attr("stroke", "darkgray")
//cx = circle.attr("cx")-0; cy = circle.attr("cy")-0;
//line.attr("x1", cx).attr("y1", cy).attr("x2", cx).attr("y2", cy).attr("stroke", "darkgray").attr("stroke-width", 25);
//joy = joystick_g.append("polygon").attr("points", `${[cx-25, cy+30, cx, cy+40, cx+25, cy+30, cx, cy-40]}`).attr("fill", "red")

joystick = {"x": 0, "y": 0, "angle": 0}

modules = []

localStorage.clear()


function SizeFromPng(data) {
    let w = 0;
    for (i=25+22; i<28+22;i++){
        w <<= 6;
        let symb = data[i];
        w += base64.findIndex((s) => s==symb);
    }
    w >>= 8;
    let h = 0;
    for (i=30+22; i<32+22;i++){
        h <<= 6;
        let symb = data[i];
        h += base64.findIndex((s) => s==symb);
    }
    nw = w/32;
    nh = h/32;
    return {width: w, height:h}
}

class D3Use {
    constructor(){
        this.el = null;
        this.base_transform = "";
        this.x=0; this.y=0;
    }

    transform(transformation, f) {
        if (this.attr("transform") == null)
            this.attr("transform", "");
        if (f){
            this.attr("transform", this.attr("transform").replace(new RegExp(this.base_transform.replaceAll("(", "\\(").replaceAll(")", "\\)")+"$"),
            (this.base_transform = transformation + " " +this.base_transform)));
//            this.base_transform = transformation + " " +this.base_transform;
            transformation = "";
        }

        this.attr("transform", transformation + " " +this.attr("transform"));
        return this;
    }

	translate(dx, dy, f=false){
		this.transform(`translate(${dx}, ${dy})`, f);
		return this;
    }

	scale(sx, sy=null, f=false, cx=this.x, cy=this.y) {
		if (sy != null) {
			 this.translate(-this.x+cx, -this.y+cy, f).transform(`scale(${sx}, ${sy})`, f).translate(this.x-cx, this.y-cy, f);
		}
		else {
			 this.translate(-this.x+cx, -this.y+cy, f).transform(`scale(${sx})`, f).translate(this.x-cx, this.y-cy, f);
		}
		return this;
	}

	rotate(ang, cx=null, cy=null, f=false){
		if (cx == null | cy == null)
			this.transform(`rotate(${ang})`, f);
		else
			this.transform(`rotate(${ang}, ${cx}, ${cy})`, f);
		return this;
	}

	attr(func, arg=null){
	    if (arg == null)
	        return this.el.attr(func);
	    else
	        return this.el.attr(func, arg);
	}

	animate() {
	    this.attr("transform", this.base_transform);
	    this.transform("");
	    return this;
	}

	transition() {
	    return this.el.transition();
	}
}


class D3Image extends D3Use{
    static count = 0;
    constructor(layer, filename, x, y, size=null, angle=0) {
        super()
        let res=null, tag;
        if ((res = localStorage.getItem(filename)) == null)
            {
            resourceLayer.append("image").attr("href", filename).attr("id", "__img"+(tag=(++D3Image.count)));
            resourceLayer.append("image").attr("href", filename).attr("id", "__img"+tag+"sc-3").attr("transform", "scale(1e-3)");
//            resourceLayer.append("use").attr("href", tag).attr("id", "__img"+tag+"sc-3").attr("transform", "scale(1e-3)");
            resourceLayer.append("use").attr("href", tag).attr("id", "__img"+tag+"sc-6").attr("transform", "scale(1e-6)");
            res = (localStorage[filename] = D3Image.count);
            }
        let ress = res;
//        if (canvas.scale < 1e-4) {
//            ress = res + "sc-3";
//        }
        this.el = layer.append("use").attr("href", "#__img"+ress)
        let bsize = document.getElementById("__img"+res).getBBox();
    //        while (bsize.width == 0)
    //            bsize = document.getElementById("__img"+res).getBBox()
        if (size == null)
            size = bsize
        this.attr("x", 0).attr("y", 0);
        this.x = x+size.width/2; this.y = y+size.height/2;
        this.scale("1e-7", "1e-8", true).rotate(angle, size.width/2, size.height/2, true).translate(x, y, true);
//        if (size)
//            this.el.attr("transform", (this.base_transform = `scale(${size.width}, ${size.height}) translate(${x * (1/size.width-1)}, ${y * (1/size.height-1)})`))
//        return this.el;
        this.animate();
        if (bsize.width != 0)
            this.sizer(size.width/bsize.width, size.height/bsize.height);
        else{
            let handler = () => {bsize = document.getElementById("__img"+res).getBBox();this.sizer(size.width/bsize.width, size.height/bsize.height);  document.getElementById("__img"+res).removeEventListener("load", handler);}
            document.getElementById("__img"+res).addEventListener("load", handler)
            console.log("!")
            }
    }

    sizer(sx, sy){
        this.base_transform = this.base_transform.replace("1e-7", sx).replace("1e-8", sy);
        this.attr("transform", this.attr("transform").replace("1e-7", sx).replace("1e-8", sy))
//        console.log("!!", this.base_transform, this.base_transform.replace("1e-7", sx).replace("1e-8", sy))
    }
}


class IModule {
    constructor(_id){
        this.id = _id;
        this.power = 0;
    }
    stringify(){
        return `{"id": ${this.id}, "power": ${this.power}}`;
    }

    set(_power){
        this.power = _power;
    }

    add(_power){
        this.power += _power;
        this.power = Math.min(Math.max(this.power, 0), 1)
    }
}


class Joystick{
    constructor(xc, yc, mx, img_base, img_connector, img_controller, mm, mr) {
//        super();
        this.joystick_g = interfaceLayer.append("g").attr("id", "joystick");
        this.circle = new D3Image(this.joystick_g, img_base, xc-100, yc-100, {width: 200, height: 200});
        this.line = new D3Image(this.joystick_g, img_connector, xc-100, yc-100, {width: 200, height: 200});
        this.joy = new D3Image(this.joystick_g, img_controller, xc-100, yc-100, {width: 160, height: 160});

        //this.line.transform("scale(1,"+"0"+ ")").attr("id", "jline");
        this.line.scale(1.2, 0).attr("id", "jline");
//        this.joy.transform("translate(20, 20)", true)
        this.joy.translate(20, 20, true);
        console.log("!")

        this.cx = xc;
        this.cy = yc;

        this.x = 0;
        this.y = 0;
        this.angle = 0;

        this.mx = mx;

        document.getElementById("joystick").addEventListener("mousemove", (event) => {this.power(event)});
        document.getElementById("joystick").addEventListener("mousewheel", (event) => {this.rot(event)});


//        this.connect();
        console.log(this)
        this.movement_module = mm;
        this.rotation_module = mr;
    }
    
    joy_update() {
        //this.circle.attr("transform", `translate(${this.x}, ${this.y})`)
        let sc = Math.min(Math.sqrt(this.x*this.x+this.y*this.y) / 60 + 1e-22, this.mx/60);

        let ang = Math.atan2(this.y, this.x);
        const sc_x = 1.2;
//        this.line.attr('transform', `scale(${sc_x},${sc}), translate(${this.cx*(1/sc_x-1)}, ${this.cy*(1/sc-1)})`)
        console.log(document.getElementById("jline").getBoundingClientRect())
        //this.line.transform(`scale(${sc_x},${sc}), translate(${this.cx*(1/sc_x-1)}, ${this.cy*(1/sc-1)})`)
        this.line.animate().scale(sc_x, sc, false, 0, 0).rotate(ang/3.14*180+90, this.cx, this.cy);
        console.log(document.getElementById("jline").getBoundingClientRect())
//        this.circle.attr("transform", `rotate(${-ang/3.14*180+90}, ${this.cx}, ${this.cy})`)
        this.circle.animate()
//        this.joy.attr("transform", `rotate(${this.angle-ang/3.14*180-90}, ${this.cx}, ${this.cy-sc*60}) translate(${0}, ${-sc*60})`)
        this.joy.animate().rotate(this.angle-(ang/3.14*180+90), this.cx, this.cy).translate(0, -60*sc).rotate(ang/3.14*180+90, this.cx, this.cy)
//        this.joy.animate().transform(`rotate(${this.angle-ang/3.14*180-90}, ${this.cx}, ${this.cy-sc*60}) translate(${0}, ${-sc*60})`)
//        this.joystick_g.attr("transform", `rotate(${ang/3.14*180+90}, ${this.cx}, ${this.cy})`)
//        this.joystick_g.transform(`rotate(${ang/3.14*180+90}, ${this.cx}, ${this.cy})`);
        this.movement_module.set(Math.min(Math.sqrt(this.x*this.x+this.y*this.y) / this.mx, 1))
        ang  = this.angle % 360
        if (ang>180)
            ang = 360 - ang
        this.rotation_module.set(ang)
    }

    power(event) {
        if (event.buttons == 1) {
//            console.log(event)
//            console.log(this)
            let k = canvas.width / document.getElementById("field").getBoundingClientRect().width;
//            k = 1;
//            console.log(k, event.offsetX * k, this.cx);
            this.x = event.offsetX * k - this.cx;
            this.y = event.offsetY * k - this.cy;

            //console.log(joystick)
            this.joy_update()
        }
        if (event.buttons == 2) {
            event.preventDefault();
            let k = canvas.width / document.getElementById("field").getBoundingClientRect().width;
            this.angle = Math.atan2(event.offsetY * k - this.cy-this.y, event.offsetX * k - this.cx-this.x) / Math.PI * 180+90;
            this.joy_update()
        }
    }

    rot(event) {
        event.preventDefault();
    //    console.log(event)
    //    console.log(event.wheelDelta)
        this.angle += event.wheelDelta * 0.5 / 200;
        this.joy_update()
    }

    connect(){
        document.getElementById("joystick").addEventListener("mousemove", (event) => {this.power(event)});
        document.getElementById("joystick").addEventListener("mousewheel", (event) => {this.rot(event)});
    }

    active_modules(){
        let ang  = this.angle % 360
        if (ang>180)
            ang = 360 - ang
        return [{id: 1, power: Math.min(Math.sqrt(this.x*this.x+this.y*this.y) / this.mx + 1e-22, 1)}, {id: 2, power: ang/180}]
    }
}


let mm = new IModule(1);
let mr = new IModule(2);

let move_control = new Joystick(canvas.width -100, canvas.height -100, 90-40*0.8, "data/icons/base.png", "data/icons/connector.png", "data/icons/controller.png", mm, mr)
console.log(move_control)

modules.push(mm)
modules.push(mr)

pnts = []
pind = 0
//move_control.connect();


colors = ["red", "purple", "green", "pink", "gray", "gold", "lime", "aqua", "silver", "blue"]
ln = colors.length;


function image(el, x, y, img) {
    return new D3Image(el, img, x, y)
}

function delay_remove(class_tag, steps) {
    d3.selectAll("."+class_tag+steps).remove()
    while (steps-- >= 0)
        {for (var el of d3.selectAll("."+class_tag+steps))
            {if (el.id)
                {el=d3.select("#"+el.id);el.attr("class", el.attr("class").replaceAll(class_tag+steps, class_tag+(steps+1)));}
            }
        }
}


connection.onopen = (event) => {
    connection.send('{"type": "New", "data": {}}');
};


connection.onmessage = (event) => {
    delay_remove("D", 5000/500)
    d3.selectAll(".IDelete").remove()
//    d3.selectAll(".ILabel").remove()
//    console.log(event.data)
    data = JSON.parse(event.data.replaceAll("'", '"'));
//    console.log(data)
    type = data["type"];
    data = data["data"];
    i = 0;
    mx = -data["self"]["x"];
    my = -data["self"]["y"];
    vx = -data["self"]["vx"];
    vy = -data["self"]["vy"];
    if (center == "base"){
        mx = 0;
        my = 0;
        vx = 0;
        vy = 0;
    }
    field.setAttribute("style", "background-image: url('data/images/back.png');background-repeat:round; background-position:"+mx*canvas.scale+"px "+my*canvas.scale+"px")
    for (cell of data["planets"]) {
//        res = image(planetLayer, cell.x, cell.y, cell.image).attr("width", cell.width).attr("height", cell.height).transition().duration(50)
//        .attr("x", cell.x+cell.vx).attr("y", cell.y+cell.vy).attr("class", "IUpdatable")
        w = cell.width;
        h = cell.height;
//        console.log(w, h, canvas)
//        console.log(w, h)
//        console.log(canvas)

        if (document.getElementById("group"+cell.id) == null){
            group = planetLayer.append("g").attr("id", "group"+cell.id);
            new D3Image(group, cell.image, ((cell.x+mx)-w/2) / 1.5e+9,
            ((cell.y+my)-h/2) / 1.5e+9, {width: w/1.5e+9, height: h/1.5e+9}).attr("class", "IUpdatable").attr("id", "planet"+cell.id)
        }
        else{
            group = d3.select("#group"+cell.id)
        }
        group.attr("class", "IUpdatable D0")
//        group .transition().duration(500).attr("transform", `translate(${(cell.vx+vx)*canvas.scale}, ${(cell.vy+vy)*canvas.scale})`).attr("class", "IUpdatable")
//        w = cell.width * canvas.scale;
//        console.log("planet"+cell.image)
//        console.log(cell)
//        console.log(cell, pnts);
        if (cell.width-0 <3000) {
//            console.log("!")
            pnts[(pind++)%500] = [(cell.x+mx), (cell.y+my)]
//            if (pind>6){
//                                 ps = interpolation(pnts);
//                                 console.log(pnts, ps);
                                                 var line = d3.line()
                .x(function(d) { return d[0] / 1.5e+9; })
                .y(function(d) { return d[1] / 1.5e+9; });
                ps = pnts.slice(pind%500).concat(pnts.slice(0, pind%500))
//                console.log(pnts, ps);
                orbitLayer.append("path").attr("d", line(ps)).attr("fill", "none").attr("class", "IUpdatable IDelete")
    .attr("stroke", "steelblue")
    .attr("stroke-width", 2/canvas.scale/1.5e+9);
//
            }
//        }
//        console.log(document.getElementById("circ"+cell.id), document.getElementById("#circ"+cell.id)==null)
        if (document.getElementById("circ"+cell.id) == null){
            circ = labelLayer.append("circle").attr("id", "circ"+cell.id);
            console.log("!")
                    }
        else {
            circ = d3.select("#circ"+cell.id)
        }
        circ.attr("cx", (cell.x+mx))
        .attr("cy", (cell.y+my)).attr("r", 45/canvas.scale).attr("class", "ILabel IPlanetLabel D0").attr("stroke", colors[(++i)%ln]).attr("stroke-width", 5/canvas.scale).attr("fill", "#ffffff00").attr("transform", "scale("+(1/1.5e+9)+')')
        .transition().duration(500).attr("cx", (cell.x+mx+cell.vx+vx)).attr("cy", (cell.y+my+cell.vy+vy))
            }
    i = 0;
    for (cell of data["ships"]) {
//        res = image(shipLayer, cell.x, cell.y, cell.image).attr("transform",
//        `rotate(${cell.angle}, ${cell.x+cell.width/2}, ${cell.y+cell.height/2})`).attr("width", cell.width).attr("height", cell.height)
//        .transition().duration(500)
//        .attr("x", cell.x+cell.vx).attr("y", cell.y+cell.vy).attr("transform",
//        `rotate(${cell.angle+cell.w}, ${cell.x+cell.width/2+cell.vx}, ${cell.y+cell.height/2+cell.vy})`).attr("class", "IUpdatable")
        w = cell.width * canvas.scale;
        h = cell.height * canvas.scale;
        group = shipLayer.append("g");
//        console.log(cell)
        new D3Image(group, cell.image, (cell.x+mx)*canvas.scale+canvas.width/2-w/2, (cell.y+my)*canvas.scale+canvas.height/2-h/2, {width: w, height: h}, angle=cell.angle).attr("class", "IUpdatable  D0")
        group .transition().duration(500).attr("transform", `translate(${(cell.vx+vx)*canvas.scale}, ${(cell.vy+vy)*canvas.scale})`).attr("class", "IUpdatable D0")
        labelLayer.append("circle").attr("cx", (cell.x+mx)*canvas.scale+canvas.width/2).attr("cy", (cell.y+my)*canvas.scale+canvas.height/2).attr("r", 25 / 1.5e+9).attr("class", "ILabel IShipLabel D0").attr("stroke", colors[(++i)%ln]).attr("stroke-width", 5/canvas.scale/1.5e+9).attr("fill", "#ffffff00")
        .transition().duration(500).attr("cx", (cell.x+mx+cell.vx+vx)*canvas.scale+canvas.width/2).attr("cy", (cell.y+my+cell.vy+vy)*canvas.scale+canvas.height/2)
    }
    setTimeout(update, 500)
};


function stylize(){
//    return

//    return
    sc = canvas.scale;
    sc *= 1.5e+9;

    d3.selectAll(".IPlanetLabel").attr("r", 45 / sc);
    d3.selectAll(".IShipLabel").attr("r", 25 / sc);
    d3.selectAll(".ILabel").attr("stroke-width", 5 /sc);

    d3.select("#scalable").attr("transform", `translate(${(canvas.x)+canvas.width/2}, ${(canvas.y)+canvas.height/2}) scale(${sc})`)
}


function scale(event){
    event.preventDefault();
//    d3.selectAll(".ILabel").remove()
//    canvas.x *= -event.wheelDelta * 1e-7 / (canvas.scale-event.wheelDelta*1e-7);
//    canvas.y *= -event.wheelDelta * 1e-7 / (canvas.scale-event.wheelDelta*1e-7);
//    planetLayer.append("circle").attr("cx", canvas.x).attr("cy", canvas.y).attr("r", 20/canvas.scale).attr("fill", "red").attr("class", "ILabel")
//    planetLayer.append("circle").attr("cx", canvas.x+100/canvas.scale).attr("cy", canvas.y).attr("r", 20/canvas.scale).attr("fill", "green").attr("class", "ILabel")
    canvas.scale += canvas.scale * 1e-2;
    d3.selectAll(".IPlanetLabel").attr("r", 45/canvas.scale/1.5e+9)
    d3.selectAll(".IShipLabel").attr("r", 25/canvas.scale/1.5e+9)
    d3.selectAll(".ILabel").attr("stroke-width", 5/canvas.scale/1.5e+9);
//    labelLayer.append("circle").attr("cx", cell.x-cell.width/2).attr("cy", cell.y-cell.height/2).attr("r", 45).attr("class", "ILabel").attr("outline", colors[(++i)%ln])

    stylize()
}

function move(event){
    if (event.buttons == 1) {
        canvas.x += event.movementX;
        canvas.y += event.movementY;
        stylize()
    }
}


function update(){
    mess = '{"type": "Update", "data": {"modules_state": ['
    for (el of modules)
        {
//        console.log(el)
        mess += el.stringify()+', ';
        }
    if (mess[-2] == ',')
        mess = mess.slice(0, -3);
    mess += ']}}';
    connection.send(mess)
//    connection.send('{"type": "Update", "data": {"modules_state": ['+move_control.active_modules()+']}}');
//    console.log('{"type": "Update", "data": {"modules_state": ['+move_control.active_modules()+']}}')
//    joystick.angle %= 360;
//    if (joystick.angle > 0 && joystick.angle < 180) joystick.angle -= 0.1;
//    if (joystick.angle >= 180) joystick.angle += 0.1;
//    //joy_update()

}

function joy_update(){
    circle.attr("transform", `translate(${joystick.x}, ${joystick.y})`)
    joy.attr("transform", `translate(${joystick.x}, ${joystick.y}), rotate(${joystick.angle}, ${cx}, ${cy})`)
    line.attr('x2', cx+joystick.x).attr("y2", cy+joystick.y);
}

function power(event) {
    if (event.buttons == 1) {
        console.log(event)
        k = canvas.width / document.getElementById("field").getBoundingClientRect().width;
//        k = 1;
        console.log(k, event.offsetX * k, parseFloat(circle.attr("cx")));
        joystick.x = event.offsetX * k - parseFloat(circle.attr("cx"));
        joystick.x = Math.max(-50, Math.min(joystick.x, 50))
        joystick.y = event.offsetY * k - parseFloat(circle.attr("cy"));
        joystick.y = Math.max(-50, Math.min(joystick.y, 50))
        //console.log(joystick)
        joy_update()
    }
}

function rot(event) {
    event.preventDefault();
//    console.log(event)
//    console.log(event.wheelDelta)
    joystick.angle += event.wheelDelta * 0.5 / 200;
    joy_update()
}


document.body.addEventListener("mousemove", move)
document.getElementById("field").addEventListener("mousewheel", scale)

stylize();


function change_movement(event) {
    console.log(event, event.keyCode)
    switch (event.keyCode) {
        case 65:
        case 68:
        case 87:
            mm.set(1);
            break;
        case 83:
            mm.set(0);
            break;
        case 81:
            mr.add(-0.01);
            break;
        case 69:
            mr.add(0.01);
            break;

        case 49:
            canvas.scale = 1e-7;
            stylize();
            break;
         case 50:
            canvas.scale = 1e-6;
            stylize();
            break;
        case 51:
            canvas.scale = 1e-5;
            stylize();
            break;
        case 52:
            canvas.scale = 1e-4;
            stylize();
            break;
        case 53:
            canvas.scale = 1e-3;
            stylize();
            break;
        case 54:
            canvas.scale = 1e-2;
            stylize();
            break;
        case 55:
            canvas.scale = 1e-1;
            stylize();
            break;
        case 56:
            canvas.scale = 1;
            stylize();
            break;
        case 9:
            event.preventDefault();
            if (center == "base") {center="user"}
            else {center="base"}
            break;
    }
}


function connect_view(event) {
    event.preventDefault();
    console.log(event)
    if (event.buttons == 2 && event.shiftKey) {
        console.log(event.target)
    }
}


document.body.addEventListener("keydown", change_movement)

document.getElementById("scalable").addEventListener("mousedown", connect_view)
document.getElementById("scalable").addEventListener("contextmenu", (event)=>{event.preventDefault();});

//document.getElementById("joystick").addEventListener("mousemove", power)
//document.getElementById("joystick").addEventListener("mousewheel", rot)
