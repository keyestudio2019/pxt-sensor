/**
 * All-in-one micro:bit sensor kit (MakeCode extension)
 *
 * Namespaces: SK6812, IRReceiver, UVSensor, SU03Voice, TM1650,
 *             DS1307, HCSR04, MFRC522 (I2C), TCS34725, OLED_SSD1306
 *
 * Default wiring: I2C SDA=P20 / SCL=P19, UART TX=P0 / RX=P1.
 * See README.md for block details.
 */


// ======================================================================
// Module: sk6812
// ======================================================================
//% color=#00A0A0 weight=90 icon="\uf0e7"
namespace SK6812 {
    const strips: neopixel.NeoPixelStrip[] = [];

    //% block="init SK6812 on %pin with %count LEDs"
    //% count.min=1 count.max=300 count.defl=8
    export function init(pin: DigitalPin, count: number): void {
        strips[pin] = neopixel.create(pin, count, NeoPixelMode.RGB);
    }

    //% block="SK6812 %pin set LED %index to R %r G %g B %b"
    //% index.min=0 index.defl=0
    //% r.min=0 r.max=255 r.defl=255
    //% g.min=0 g.max=255 g.defl=0
    //% b.min=0 b.max=255 b.defl=0
    export function setPixel(pin: DigitalPin, index: number, r: number, g: number, b: number): void {
        const s = strips[pin];
        if (s) s.setPixelColor(index, neopixel.rgb(r, g, b));
    }

    //% block="SK6812 %pin set all R %r G %g B %b"
    //% r.min=0 r.max=255 r.defl=0
    //% g.min=0 g.max=255 g.defl=0
    //% b.min=0 b.max=255 b.defl=255
    export function setAll(pin: DigitalPin, r: number, g: number, b: number): void {
        const s = strips[pin];
        if (!s) return;
        const c = neopixel.rgb(r, g, b);
        for (let i = 0; i < s.length(); i++) {
            s.setPixelColor(i, c);
        }
    }

    //% block="SK6812 %pin show"
    export function show(pin: DigitalPin): void {
        const s = strips[pin];
        if (s) s.show();
    }

    //% block="SK6812 %pin clear"
    export function clear(pin: DigitalPin): void {
        const s = strips[pin];
        if (s) {
            s.clear();
            s.show();
        }
    }

    //% block="SK6812 %pin rainbow wait %wait ms"
    //% wait.min=0 wait.defl=50
    export function rainbow(pin: DigitalPin, wait: number): void {
        const s = strips[pin];
        if (!s) return;
        const n = s.length();
        for (let j = 0; j < 256; j++) {
            for (let i = 0; i < n; i++) {
                s.setPixelColor(i, wheel((i * 256 / n + j) & 255));
            }
            s.show();
            basic.pause(wait);
        }
    }

    function wheel(pos: number): number {
        if (pos < 85) return neopixel.rgb(255 - pos * 3, pos * 3, 0);
        if (pos < 170) {
            pos -= 85;
            return neopixel.rgb(0, 255 - pos * 3, pos * 3);
        }
        pos -= 170;
        return neopixel.rgb(pos * 3, 0, 255 - pos * 3);
    }
}


// ======================================================================
// Module: ir_receiver
// ======================================================================
//% color=#C0392B weight=85 icon="\uf1eb"
namespace IRReceiver {
    //% block="read NEC IR code on %pin"
    export function read(pin: DigitalPin): number {
        // 9ms leader low
        let t = pins.pulseIn(pin, PulseValue.Low, 20000);
        if (t < 8000 || t > 10000) return 0;
        // 4.5ms leader high
        t = pins.pulseIn(pin, PulseValue.High, 10000);
        if (t < 4000 || t > 5000) return 0;

        let code = 0;
        for (let i = 0; i < 32; i++) {
            pins.pulseIn(pin, PulseValue.Low, 2000);   // 560us
            const h = pins.pulseIn(pin, PulseValue.High, 3000);
            code = (code << 1) | (h > 1000 ? 1 : 0);
        }
        return code;
    }

    //% block="on NEC IR command on %pin"
    export function onCommand(pin: DigitalPin, handler: (code: number) => void): void {
        control.inBackground(function () {
            while (true) {
                const c = read(pin);
                if (c) handler(c);
                basic.pause(20);
            }
        });
    }

    //% block="NEC address of %code"
    export function address(code: number): number {
        return code & 0xFF;
    }

    //% block="NEC command of %code"
    export function command(code: number): number {
        return (code >> 16) & 0xFF;
    }

    //% block="NEC code %code valid"
    export function valid(code: number): boolean {
        const addr = code & 0xFF;
        const cmd = (code >> 16) & 0xFF;
        const naddr = (code >> 8) & 0xFF;
        const ncmd = (code >> 24) & 0xFF;
        return ((addr ^ naddr) === 0xFF) && ((cmd ^ ncmd) === 0xFF);
    }
}


// ======================================================================
// Module: uv_sensor
// ======================================================================
//% color=#F39C12 weight=80 icon="\uf185"
namespace UVSensor {
    //% block="UV raw value on %pin"
    export function raw(pin: AnalogPin): number {
        return pins.analogReadPin(pin);
    }

    //% block="UV voltage on %pin"
    export function voltage(pin: AnalogPin): number {
        return Math.round(pins.analogReadPin(pin) * 3.3 / 1023 * 100) / 100;
    }

    //% block="UV index on %pin offset %offset scale %scale"
    //% offset.defl=0.5
    //% scale.defl=5
    export function index(pin: AnalogPin, offset: number, scale: number): number {
        const v = pins.analogReadPin(pin) * 3.3 / 1023 - offset;
        if (v <= 0) return 0;
        return Math.round(v * scale * 10) / 10;
    }
}


// ======================================================================
// Module: su03_voice
// ======================================================================
//% color=#8E44AD weight=78 icon="\uf130"
namespace SU03Voice {
    //% block="on SU-03T ASCII command"
    export function onAsciiCommand(handler: (text: string) => void): void {
        serial.onDataReceived(serial.delimiters(Delimiters.NewLine), function () {
            const s = serial.readString().trim();
            if (s.length > 0) handler(s);
        });
    }

    //% block="on SU-03T frame command header %h1 %h2"
    //% h1.defl=170 h2.defl=85
    export function onFrameCommand(h1: number, h2: number, handler: (id: number) => void): void {
        let buf: number[] = [];
        control.inBackground(function () {
            while (true) {
                const s = serial.readString();
                for (let i = 0; i < s.length; i++) {
                    buf.push(s.charCodeAt(i) & 0xFF);
                }
                while (buf.length >= 3) {
                    let idx = -1;
                    for (let i = 0; i < buf.length - 1; i++) {
                        if (buf[i] === h1 && buf[i + 1] === h2) {
                            idx = i;
                            break;
                        }
                    }
                    if (idx < 0) {
                        buf = [];
                        break;
                    }
                    if (idx > 0) buf = buf.slice(idx);
                    if (buf.length >= 3) {
                        const id = buf[2];
                        buf = buf.slice(3);
                        handler(id);
                    }
                }
                basic.pause(10);
            }
        });
    }

    //% block="SU-03T send %text"
    export function send(text: string): void {
        serial.writeString(text);
    }

    //% block="SU-03T set baud %baud"
    export function setBaud(baud: BaudRate): void {
        serial.setBaudRate(baud);
    }
}


// ======================================================================
// Module: tm1650
// ======================================================================
//% color=#16A085 weight=82 icon="\uf26c"
namespace TM1650 {
    let _sda: DigitalPin = DigitalPin.P0;
    let _scl: DigitalPin = DigitalPin.P1;

    const FONT: { [key: string]: number } = {
        "0": 0x3F, "1": 0x06, "2": 0x5B, "3": 0x4F,
        "4": 0x66, "5": 0x6D, "6": 0x7D, "7": 0x07,
        "8": 0x7F, "9": 0x6F,
        "A": 0x77, "b": 0x7C, "C": 0x39, "d": 0x5E,
        "E": 0x79, "F": 0x71, "-": 0x40, " ": 0x00
    };

    //% block="init TM1650 SDA %sda SCL %scl"
    export function init(sda: DigitalPin, scl: DigitalPin): void {
        _sda = sda;
        _scl = scl;
        pinMode(_sda, 1);
        pinMode(_scl, 1);
        write(_sda, 1);
        write(_scl, 1);
        setBrightness(4);
    }

    function pinMode(pin: DigitalPin, value: number): void {
        pins.digitalWritePin(pin, value);
    }

    function write(pin: DigitalPin, value: number): void {
        pins.digitalWritePin(pin, value);
    }

    function start(): void {
        write(_sda, 1);
        write(_scl, 1);
        control.waitMicros(2);
        write(_sda, 0);
        control.waitMicros(2);
        write(_scl, 0);
    }

    function stop(): void {
        write(_scl, 0);
        write(_sda, 0);
        control.waitMicros(2);
        write(_scl, 1);
        control.waitMicros(2);
        write(_sda, 1);
    }

    function writeByte(value: number): void {
        for (let i = 7; i >= 0; i--) {
            write(_scl, 0);
            write(_sda, (value >> i) & 1);
            control.waitMicros(2);
            write(_scl, 1);
            control.waitMicros(2);
        }
        // ACK slot ignored
        write(_scl, 0);
        write(_sda, 1);
        control.waitMicros(2);
        write(_scl, 1);
        control.waitMicros(2);
        write(_scl, 0);
    }

    function send_byte(addr: number, data: number): void {
        start();
        writeByte(addr);
        writeByte(data);
        stop();
    }

    //% block="TM1650 brightness %level (0=off)"
    //% level.min=0 level.max=7 level.defl=4
    export function setBrightness(level: number): void {
        level = Math.max(0, Math.min(7, Math.floor(level)));
        send_byte(0x48, level === 0 ? 0x00 : (0x08 | level));
    }

    //% block="TM1650 show number %number"
    export function showNumber(number: number): void {
        let s = "" + Math.floor(number);
        while (s.length < 4) s = " " + s;
        s = s.substr(s.length - 4, 4);
        for (let i = 0; i < 4; i++) {
            const ch = s.charAt(i);
            setDigit(i, FONT[ch] === undefined ? 0 : FONT[ch]);
        }
    }

    //% block="TM1650 show text %text"
    export function showText(text: string): void {
        let s = text;
        while (s.length < 4) s = " " + s;
        s = s.substr(s.length - 4, 4);
        for (let i = 0; i < 4; i++) {
            const ch = s.charAt(i);
            setDigit(i, FONT[ch] === undefined ? 0 : FONT[ch]);
        }
    }

    //% block="TM1650 digit %position segments %segments"
    //% position.min=0 position.max=3
    //% segments.defl=63
    export function setDigit(position: number, segments: number): void {
        if (position >= 0 && position < 4) {
            send_byte(0x34 + position, segments & 0xFF);
        }
    }

    //% block="TM1650 clear"
    export function clear(): void {
        for (let i = 0; i < 4; i++) setDigit(i, 0);
    }
}


// ======================================================================
// Module: ds1307
// ======================================================================
//% color=#2E86C1 weight=76 icon="\uf017"
namespace DS1307 {
    const ADDR = 0x68;

    function bcd2dec(b: number): number {
        return ((b >> 4) & 0x0F) * 10 + (b & 0x0F);
    }

    function dec2bcd(d: number): number {
        d = Math.floor(d);
        return (((d / 10) | 0) << 4) | (d % 10);
    }

    function readRegs(reg: number, len: number): Buffer {
        const b = pins.createBuffer(1);
        b[0] = reg;
        pins.i2cWriteBuffer(ADDR, b);
        return pins.i2cReadBuffer(ADDR, len);
    }

    //% block="DS1307 set date %year/%month/%day %hour:%minute:%second weekday %weekday"
    //% weekday.min=1 weekday.max=7 weekday.defl=1
    export function setDateTime(year: number, month: number, day: number,
        hour: number, minute: number, second: number, weekday: number): void {
        let y = year >= 100 ? year - 2000 : year;
        const buf = pins.createBuffer(8);
        buf[0] = 0x00;
        buf[1] = dec2bcd(second) & 0x7F;
        buf[2] = dec2bcd(minute) & 0x7F;
        buf[3] = dec2bcd(hour) & 0x3F;   // 24-hour mode
        buf[4] = dec2bcd(weekday) & 0x07;
        buf[5] = dec2bcd(day) & 0x3F;
        buf[6] = dec2bcd(month) & 0x1F;
        buf[7] = dec2bcd(y);
        pins.i2cWriteBuffer(ADDR, buf);
    }

    //% block="DS1307 year"
    export function year(): number {
        return 2000 + bcd2dec(readRegs(0x06, 1)[0]);
    }

    //% block="DS1307 month"
    export function month(): number {
        return bcd2dec(readRegs(0x05, 1)[0] & 0x1F);
    }

    //% block="DS1307 day"
    export function day(): number {
        return bcd2dec(readRegs(0x04, 1)[0] & 0x3F);
    }

    //% block="DS1307 hour"
    export function hour(): number {
        return bcd2dec(readRegs(0x02, 1)[0] & 0x3F);
    }

    //% block="DS1307 minute"
    export function minute(): number {
        return bcd2dec(readRegs(0x01, 1)[0] & 0x7F);
    }

    //% block="DS1307 second"
    export function second(): number {
        return bcd2dec(readRegs(0x00, 1)[0] & 0x7F);
    }

    //% block="DS1307 time string"
    export function timeString(): string {
        const h = hour();
        const m = minute();
        const s = second();
        const pad = (n: number): string => n < 10 ? "0" + n : "" + n;
        return pad(h) + ":" + pad(m) + ":" + pad(s);
    }
}


// ======================================================================
// Module: hcsr04
// ======================================================================
//% color=#27AE60 weight=88 icon="\uf0e4"
namespace HCSR04 {
    //% block="HC-SR04 distance (cm) trig %trig echo %echo"
    export function distance(trig: DigitalPin, echo: DigitalPin): number {
        pins.digitalWritePin(trig, 0);
        control.waitMicros(2);
        pins.digitalWritePin(trig, 1);
        control.waitMicros(10);
        pins.digitalWritePin(trig, 0);

        const us = pins.pulseIn(echo, PulseValue.High, 30000);
        if (us <= 0) return -1;
        return Math.round(us * 0.0343 / 2 * 10) / 10;
    }

    //% block="HC-SR04 distance (cm) on trig %trig echo %echo retry %times"
    //% times.min=1 times.max=10 times.defl=3
    export function distanceAverage(trig: DigitalPin, echo: DigitalPin, times: number): number {
        let sum = 0;
        let count = 0;
        for (let i = 0; i < times; i++) {
            const d = distance(trig, echo);
            if (d >= 0) {
                sum += d;
                count++;
            }
            basic.pause(60);
        }
        if (count === 0) return -1;
        return Math.round(sum / count * 10) / 10;
    }
}


// ======================================================================
// Module: mfrc522
// ======================================================================
//% color=#E67E22 weight=72 icon="\uf2c2"
namespace MFRC522 {
    const PCD_COMMAND = 0x01;
    const PCD_DIVIRQ = 0x05;
    const PCD_ERROR = 0x06;
    const PCD_FIFODATA = 0x09;
    const PCD_CONTROL = 0x08;
    const PCD_BITFRAMING = 0x0D;
    const PCD_MODE = 0x11;
    const PCD_TXCONTROL = 0x14;
    const PCD_TXASK = 0x15;
    const PCD_CRCRESULT_M = 0x21;
    const PCD_CRCRESULT_L = 0x22;
    const PCD_MODWIDTH = 0x24;
    const PCD_RFCFG = 0x26;
    const PCD_FIFOLEVEL = 0x3A;
    const PCD_VERSION = 0x37;

    const PCD_IDLE = 0x00;
    const PCD_CALCCRC = 0x03;
    const PCD_TRANSCEIVE = 0x0C;
    const PCD_RESET = 0x0F;

    const PICC_REQIDL = 0x26;
    const PICC_ANTICOLL1 = 0x93;
    const PICC_ANTICOLL2 = 0x95;
    const PICC_HALT = 0x50;

    let _addr = 0x28; // 7-bit I2C address of MFRC522 I2C modules

    //% block="init MFRC522 I2C address %address"
    //% address.defl=40
    export function init(address: number): void {
        _addr = address & 0x7F;
        reset();
        writeReg(PCD_MODE, 0x3D);
        writeReg(PCD_CONTROL, 0x00);
        writeReg(PCD_TXASK, 0x40);
        writeReg(PCD_MODWIDTH, 0x26);
        writeReg(PCD_RFCFG, 0x70);
        setBits(PCD_TXCONTROL, 0x03); // antenna on
    }

    // ---------- I2C register access ----------
    function writeReg(reg: number, value: number): void {
        const b = pins.createBuffer(2);
        b[0] = reg & 0x3F;
        b[1] = value & 0xFF;
        pins.i2cWriteBuffer(_addr, b);
    }

    function setPointer(reg: number): void {
        const b = pins.createBuffer(1);
        b[0] = reg & 0x3F;
        pins.i2cWriteBuffer(_addr, b);
    }

    function readReg(reg: number): number {
        setPointer(reg);
        return pins.i2cReadBuffer(_addr, 1)[0];
    }

    function readFifo(count: number): number[] {
        setPointer(PCD_FIFODATA);
        const d = pins.i2cReadBuffer(_addr, count);
        const out: number[] = [];
        for (let i = 0; i < count; i++) out.push(d[i]);
        return out;
    }

    function setBits(reg: number, mask: number): void {
        writeReg(reg, readReg(reg) | mask);
    }

    function reset(): void {
        writeReg(PCD_COMMAND, PCD_RESET);
        for (let i = 0; i < 100; i++) {
            if (!(readReg(PCD_COMMAND) & 0x10)) break;
            basic.pause(1);
        }
    }

    //% block="MFRC522 version register"
    export function version(): number {
        return readReg(PCD_VERSION);
    }

    // ---------- helpers ----------
    function crc(data: number[]): number[] {
        writeReg(PCD_COMMAND, PCD_IDLE);
        writeReg(PCD_DIVIRQ, readReg(PCD_DIVIRQ) & 0xFB);
        for (let i = 0; i < data.length; i++) writeReg(PCD_FIFODATA, data[i]);
        writeReg(PCD_COMMAND, PCD_CALCCRC);
        for (let i = 0; i < 200; i++) {
            if (readReg(PCD_DIVIRQ) & 0x04) break;
        }
        return [readReg(PCD_CRCRESULT_L), readReg(PCD_CRCRESULT_M)];
    }

    function transceive(data: number[], bitFraming: number, timeoutMs: number): number[] {
        writeReg(PCD_COMMAND, PCD_IDLE);
        writeReg(PCD_BITFRAMING, bitFraming);
        setBits(PCD_CONTROL, 0x80); // flush FIFO
        for (let i = 0; i < data.length; i++) writeReg(PCD_FIFODATA, data[i]);
        writeReg(PCD_COMMAND, PCD_TRANSCEIVE);
        for (let i = 0; i < timeoutMs; i++) {
            if (readReg(0x04) & 0x30) break; // RxIRq or IdleIRq
            basic.pause(1);
        }
        writeReg(PCD_BITFRAMING, 0);
        const result: number[] = [];
        const err = readReg(PCD_ERROR);
        if (!(err & 0x1B)) {
            const n = readReg(PCD_FIFOLEVEL) & 0x0F;
            if (n > 0) {
                const fifo = readFifo(n);
                for (let i = 0; i < fifo.length; i++) result.push(fifo[i]);
            }
        }
        writeReg(PCD_COMMAND, PCD_IDLE);
        return result;
    }

    function select(cascade: number, uid: number[]): number {
        const data: number[] = [cascade, 0x70];
        for (let i = 0; i < 4; i++) data.push(uid[i]);
        const c = crc(data);
        data.push(c[0]);
        data.push(c[1]);
        const r = transceive(data, 0, 40);
        return r.length > 0 ? r[0] : 0;
    }

    function halt(): void {
        const data: number[] = [PICC_HALT, 0x57];
        const c = crc(data);
        data.push(c[0]);
        data.push(c[1]);
        transceive(data, 0, 20);
    }

    //% block="MFRC522 card present"
    export function cardPresent(): boolean {
        const r = transceive([PICC_REQIDL], 0x07, 30);
        return r.length >= 2;
    }

    //% block="MFRC522 read UID"
    export function readUid(): string {
        if (!cardPresent()) return "";
        let r = transceive([PICC_ANTICOLL1, 0x20], 0, 40);
        if (r.length < 5) return "";
        const uid: number[] = [r[0], r[1], r[2], r[3]];
        let sak = select(PICC_ANTICOLL1, uid);
        if (sak === 0) return "";
        if (sak & 0x04) {
            r = transceive([PICC_ANTICOLL2, 0x20], 0, 40);
            if (r.length < 5) return "";
            uid.push(r[0], r[1], r[2], r[3]);
            sak = select(PICC_ANTICOLL2, [uid[4], uid[5], uid[6], uid[7]]);
            if (sak === 0 || (sak & 0x04)) return "";
        }
        halt();
        let out = "";
        for (let i = 0; i < uid.length; i++) {
            let h = "0123456789ABCDEF".charAt((uid[i] >> 4) & 0x0F);
            h += "0123456789ABCDEF".charAt(uid[i] & 0x0F);
            out += h;
        }
        return out;
    }
}


// ======================================================================
// Module: tcs34725
// ======================================================================
//% color=#9B59B6 weight=70 icon="\uf53f"
namespace TCS34725 {
    const ADDR = 0x29;
    let _ready = false;

    function writeReg(reg: number, value: number): void {
        const b = pins.createBuffer(2);
        b[0] = reg;
        b[1] = value & 0xFF;
        pins.i2cWriteBuffer(ADDR, b);
    }

    function readRegs(reg: number, len: number): Buffer {
        const b = pins.createBuffer(1);
        b[0] = reg;
        pins.i2cWriteBuffer(ADDR, b);
        return pins.i2cReadBuffer(ADDR, len);
    }

    //% block="init TCS34725 gain %gain atime %atime"
    //% gain.defl=1 atime.defl=212
    export function init(gain: number, atime: number): void {
        const gains: number[] = [0x00, 0x01, 0x02, 0x03];
        let g = 0;
        if (gain >= 60) g = 3;
        else if (gain >= 16) g = 2;
        else if (gain >= 4) g = 1;
        writeReg(0x00, 0x00);
        writeReg(0x01, atime & 0xFF);
        writeReg(0x03, 0x00);
        writeReg(0x0F, gains[g]);
        writeReg(0x00, 0x01);
        basic.pause(5);
        writeReg(0x00, 0x03);
        basic.pause(10);
        _ready = true;
    }

    //% block="TCS34725 device ID"
    export function deviceId(): number {
        return readRegs(0x12, 1)[0];
    }

    function channels(): number[] {
        const d = readRegs(0x14, 8);
        return [
            d[0] | (d[1] << 8),
            d[2] | (d[3] << 8),
            d[4] | (d[5] << 8),
            d[6] | (d[7] << 8)
        ];
    }

    //% block="TCS34725 clear"
    export function clear(): number { return channels()[0]; }

    //% block="TCS34725 red"
    export function red(): number { return channels()[1]; }

    //% block="TCS34725 green"
    export function green(): number { return channels()[2]; }

    //% block="TCS34725 blue"
    export function blue(): number { return channels()[3]; }
}


// ======================================================================
// Module: oled_ssd1306
// ======================================================================
//% color=#34495E weight=68 icon="\uf26c"
namespace OLED_SSD1306 {
    let _addr = 0x3C;
    let _height = 64;
    let _buf: Buffer = pins.createBuffer(1024);

    // 5x7 font, 5 bytes per glyph, bit0 = top row. Covers ASCII 0x20..0x5A.
    const FONT: number[] = [
        0x00,0x00,0x00,0x00,0x00, 0x00,0x00,0x5F,0x00,0x00, // space !
        0x00,0x07,0x00,0x07,0x00, 0x14,0x7F,0x14,0x7F,0x14, // " #
        0x24,0x2A,0x7F,0x2A,0x12, 0x23,0x13,0x08,0x64,0x62, // $ %
        0x36,0x49,0x55,0x22,0x50, 0x00,0x05,0x03,0x00,0x00, // & '
        0x00,0x1C,0x22,0x41,0x00, 0x00,0x41,0x22,0x1C,0x00, // ( )
        0x14,0x08,0x3E,0x08,0x14, 0x08,0x08,0x3E,0x08,0x08, // * +
        0x00,0x50,0x30,0x00,0x00, 0x08,0x08,0x08,0x08,0x08, // , -
        0x00,0x60,0x60,0x00,0x00, 0x20,0x10,0x08,0x04,0x02, // . /
        0x3E,0x51,0x49,0x45,0x3E, 0x00,0x42,0x7F,0x40,0x00, // 0 1
        0x42,0x61,0x51,0x49,0x46, 0x21,0x41,0x45,0x4B,0x31, // 2 3
        0x18,0x14,0x12,0x7F,0x10, 0x27,0x45,0x45,0x45,0x39, // 4 5
        0x3C,0x4A,0x49,0x49,0x30, 0x01,0x71,0x09,0x05,0x03, // 6 7
        0x36,0x49,0x49,0x49,0x36, 0x06,0x49,0x49,0x29,0x1E, // 8 9
        0x00,0x36,0x36,0x00,0x00, 0x00,0x56,0x36,0x00,0x00, // : ;
        0x08,0x14,0x22,0x41,0x00, 0x14,0x14,0x14,0x14,0x14, // < =
        0x00,0x41,0x22,0x14,0x08, 0x02,0x01,0x51,0x09,0x06, // > ?
        0x32,0x49,0x79,0x41,0x3E, 0x7E,0x11,0x11,0x11,0x7E, // @ A
        0x7F,0x49,0x49,0x49,0x36, 0x3E,0x41,0x41,0x41,0x22, // B C
        0x7F,0x41,0x41,0x22,0x1C, 0x7F,0x49,0x49,0x49,0x41, // D E
        0x7F,0x09,0x09,0x09,0x01, 0x3E,0x41,0x49,0x49,0x7A, // F G
        0x7F,0x08,0x08,0x08,0x7F, 0x00,0x41,0x7F,0x41,0x00, // H I
        0x20,0x40,0x41,0x3F,0x01, 0x7F,0x08,0x14,0x22,0x41, // J K
        0x7F,0x40,0x40,0x40,0x40, 0x7F,0x02,0x0C,0x02,0x7F, // L M
        0x7F,0x04,0x08,0x10,0x7F, 0x3E,0x41,0x41,0x41,0x3E, // N O
        0x7F,0x09,0x09,0x09,0x06, 0x3E,0x41,0x51,0x21,0x5E, // P Q
        0x7F,0x09,0x19,0x29,0x46, 0x46,0x49,0x49,0x49,0x31, // R S
        0x01,0x01,0x7F,0x01,0x01, 0x3F,0x40,0x40,0x40,0x3F, // T U
        0x1F,0x20,0x40,0x20,0x1F, 0x3F,0x40,0x38,0x40,0x3F, // V W
        0x63,0x14,0x08,0x14,0x63, 0x07,0x08,0x70,0x08,0x07, // X Y
        0x61,0x51,0x49,0x45,0x43  // Z
    ];

    function cmd(commands: number[]): void {
        const b = pins.createBuffer(commands.length + 1);
        b[0] = 0x00;
        for (let i = 0; i < commands.length; i++) b[i + 1] = commands[i];
        pins.i2cWriteBuffer(_addr, b);
    }

    function data(dataBuf: Buffer): void {
        for (let i = 0; i < dataBuf.length; i += 32) {
            const len = Math.min(32, dataBuf.length - i);
            const b = pins.createBuffer(len + 1);
            b[0] = 0x40;
            for (let j = 0; j < len; j++) b[j + 1] = dataBuf[i + j];
            pins.i2cWriteBuffer(_addr, b);
        }
    }

    //% block="init OLED SSD1306 address %address height %height"
    //% address.defl=60 height.defl=64
    export function init(address: number, height: number): void {
        _addr = address;
        _height = height;
        _buf = pins.createBuffer(128 * _height / 8);
        const h = _height;
        cmd([
            0xAE, 0xD5, 0x80, 0xA8, h - 1, 0xD3, 0x00, 0x40,
            0x8D, 0x14, 0x20, 0x00, 0xA1, 0xC8,
            0xDA, h === 64 ? 0x12 : 0x02,
            0x81, 0xCF, 0xD9, 0xF1, 0xDB, 0x40,
            0xA4, 0xA6, 0xAF
        ]);
        clear();
        show();
    }

    //% block="OLED clear"
    export function clear(): void {
        for (let i = 0; i < _buf.length; i++) _buf[i] = 0;
    }

    //% block="OLED pixel x %x y %y %on"
    export function pixel(x: number, y: number, on: boolean): void {
        if (x < 0 || x >= 128 || y < 0 || y >= _height) return;
        const idx = Math.floor(y / 8) * 128 + x;
        const mask = 1 << (7 - (y % 8));
        if (on) _buf[idx] |= mask;
        else _buf[idx] &= ~mask;
    }

    //% block="OLED text %text x %x y %y"
    //% x.defl=0 y.defl=0
    export function drawText(text: string, x: number, y: number): void {
        for (let k = 0; k < text.length; k++) {
            let c = text.charCodeAt(k);
            if (c < 0x20 || c > 0x5A) c = 0x20;
            const idx = (c - 0x20) * 5;
            for (let col = 0; col < 5; col++) {
                const bits = FONT[idx + col];
                for (let row = 0; row < 7; row++) {
                    if ((bits >> row) & 1) pixel(x + k * 6 + col, y + row, true);
                }
            }
        }
    }

    //% block="OLED show"
    export function show(): void {
        cmd([0x21, 0, 127, 0x22, 0, _height / 8 - 1]);
        data(_buf);
    }

    //% block="OLED contrast %value"
    //% value.min=0 value.max=255 value.defl=207
    export function contrast(value: number): void {
        cmd([0x81, value & 0xFF]);
    }
}
