# micro:bit Sensor Kit (All-in-One)

A MakeCode extension for micro:bit with 10 sensor modules in a single `main.ts`:
SK6812 RGB, NEC IR receiver, UV sensor, SU-03T voice, TM1650 4-digit display,
DS1307 RTC, HC-SR04 ultrasonic, MFRC522 RFID (I2C, address 0x28),
TCS34725 colour sensor and SSD1306 OLED (I2C).

## Use as Extension

Open https://makecode.microbit.org/ , create a new project, open the gear menu
-> **Extensions**, paste the repository URL (without `.git`):

```
https://github.com/keyestudio2019/pxt-sensor
```

Then click the extension to add it. Ten block categories will appear:
`SK6812`, `IRReceiver`, `UVSensor`, `SU03Voice`, `TM1650`, `DS1307`,
`HCSR04`, `MFRC522`, `TCS34725`, `OLED_SSD1306`.

## Wiring

- I2C: SDA = P20, SCL = P19 (OLED 0x3C, TCS34725 0x29, DS1307 0x68, MFRC522 0x28)
- UART (SU-03T): TX = P0, RX = P1, 9600 baud
- SK6812 / UV: P0; IR receiver: P1
- TM1650: SDA = P0, SCL = P1
- HC-SR04: TRIG = P0, ECHO = P1 (use a divider to bring 5V echo down to 3.3V)

## Edit this project

Open https://makecode.microbit.org/ -> Import -> Import URL and paste the
repository URL to edit the extension itself.

for PXT/microbit
