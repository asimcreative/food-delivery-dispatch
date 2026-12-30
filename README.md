# Food Delivery Dispatch: free, open-source delivery dispatch board for restaurants, with rider assignment, a rider app, order tracking and a delivery time report

[![Live demo](https://img.shields.io/badge/live%20demo-open-0f766e?style=flat-square)](https://asimcreative.github.io/food-delivery-dispatch/) [![CI](https://github.com/asimcreative/food-delivery-dispatch/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/food-delivery-dispatch/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

Food Delivery Dispatch is a free, open-source delivery dispatch board for restaurants that shows every incoming delivery order, lets you assign a rider and follows each order from cooking to the customer's door. It runs in the browser with sample data, so you can try every screen without creating an account.

[![Watch the demo video](docs/poster.png)](https://asimcreative.github.io/food-delivery-dispatch/docs/demo.mp4)

**[Watch the demo video](https://asimcreative.github.io/food-delivery-dispatch/docs/demo.mp4)** · **[Open the live demo](https://asimcreative.github.io/food-delivery-dispatch/)** · No sign-up, no install. Sample data loads on first visit.

## Try the live demo

| Screen | What it shows | Open |
|---|---|---|
| Customer order | The customer's phone: menu with search, order, delivery area and fee, cash on delivery or bank transfer, then live order tracking with the rider's name. | [Open](https://asimcreative.github.io/food-delivery-dispatch/demo/#/order) |
| Dispatch board | Every open order in New, Cooking, Ready for pickup and On the way, with due times, late warnings, rider assignment, order details, a delivery slip and today's delivered list. | [Open](https://asimcreative.github.io/food-delivery-dispatch/demo/#/dispatch) |
| Rider app | What a rider sees on their phone: deliveries with address and call button, cash to collect, Picked up and Delivered buttons, and cash to hand in. | [Open](https://asimcreative.github.io/food-delivery-dispatch/demo/#/rider?id=r3) |
| Riders | Every rider's status now, deliveries, ride time and on-time count for today, cash each rider holds, taking the cash in, shifts, and adding riders. | [Open](https://asimcreative.github.io/food-delivery-dispatch/demo/#/riders) |
| Delivery time report | Average order to door time, on-time rate, late orders, time spent in the kitchen, waiting for a rider and on the road, by hour, day, rider and area. | [Open](https://asimcreative.github.io/food-delivery-dispatch/demo/#/report) |
| Menu and settings | Restaurant name and phone, currency, promised delivery time, delivery areas with fees, and the menu with prices and dishes not available today. | [Open](https://asimcreative.github.io/food-delivery-dispatch/demo/#/settings) |

Tip: Open the dispatch board on your laptop and the customer screen or the rider app in a second tab or window of the same browser, then place an order, assign a rider and watch each screen update.

## Screenshots

**Every delivery order on one board, from New to On the way**

![Every delivery order on one board, from New to On the way](docs/screenshots/1-dispatch.png)

**Customers order on their phone and pay cash on delivery or by bank transfer**

![Customers order on their phone and pay cash on delivery or by bank transfer](docs/screenshots/2-customer-order.png)

**Assign a rider, with free riders first and riders going to the same area marked**

![Assign a rider, with free riders first and riders going to the same area marked](docs/screenshots/3-assign-rider.png)

**The customer follows the order and sees which rider is coming**

![The customer follows the order and sees which rider is coming](docs/screenshots/4-tracking.png)

**Riders see the address, a call button and the cash to collect**

![Riders see the address, a call button and the cash to collect](docs/screenshots/5-rider-app.png)

**See what each rider is doing and take in the cash they collected**

![See what each rider is doing and take in the cash they collected](docs/screenshots/6-riders.png)

**The delivery time report shows where the minutes go: kitchen, waiting and road**

![The delivery time report shows where the minutes go: kitchen, waiting and road](docs/screenshots/7-report.png)

**Set your promised time, delivery areas and fees, and the menu**

![Set your promised time, delivery areas and fees, and the menu](docs/screenshots/8-settings.png)

## Features

- **Dispatch board:** Orders move through New, Cooking, Ready for pickup and On the way with one tap, and every move can be undone.
- **Assign a rider:** Pick from free riders first; riders already going to the same area are marked so you can send two orders together.
- **Due times and late warnings:** Each order shows when it is due from your promised delivery time, turns amber when time is short and red when it is late.
- **Rider app:** Riders see the address, a call button, what to collect and big Picked up and Delivered buttons on their phone.
- **Customer ordering and tracking:** Customers order from their phone, choose their area for the delivery fee and follow the order until it arrives.
- **Phone orders:** Staff enter orders taken on the phone with the same simple form, and they land on the board like app orders.
- **Cash with riders:** See how much cash each rider has collected and record it when they hand it in at the counter.
- **Bank transfer check:** Orders paid by bank transfer stay marked until staff confirm the transfer, so riders know whether to collect.
- **Delivery time report:** Order to door time split into kitchen, waiting for a rider and on the road, with on-time rate, late orders, riders and areas.
- **Delivery slip:** Print a slip with the address, items, total and what to collect for the rider to carry.
- **New order chime:** The board and the rider app play a short sound for new orders and new deliveries once sound is turned on, with a switch to mute it.
- **Live sync:** Screens open in the same browser update each other within a second, with no server.

## How it works

1. A customer orders on their phone, or staff enter a phone order, and it lands in New on the dispatch board with a chime.
2. The kitchen starts cooking and marks the order ready, and the board shows how long each order has left before it is late.
3. Dispatch assigns a free rider; the order appears on that rider's phone at once.
4. The rider taps Picked up, rides to the customer, collects the cash and taps Delivered.
5. The customer follows each step on their phone, with the rider's name and a call button.
6. Back at the counter, the rider hands in the cash and staff record it on the riders screen.
7. The owner checks the delivery time report to see where the minutes go and which areas or hours run late.

## Who it is for

It is for restaurant, takeaway and cloud kitchen owners who run their own delivery riders and want to see how a dispatch screen would work before they spend money on one, and for developers who build systems for them. Owners see the full flow: an order comes in from the customer's phone or a phone call, the kitchen cooks it, a rider is assigned, the rider picks it up and delivers it, the cash comes back to the counter and the report shows how long it all took. Developers get small, readable plain JavaScript with no build step that they can take apart and build on.

## Run it on your own computer

It is plain HTML, CSS and JavaScript with no build step and no server code.

1. Download or clone this repository: `git clone https://github.com/asimcreative/food-delivery-dispatch.git`
2. In the folder, start any static file server, for example `python -m http.server 8000`
3. Open `http://localhost:8000/` in your browser.

To change the sample data, menu or settings, edit `demo/data.js` (menu, delivery areas, riders, sample orders and settings). The look is in `demo/styles.css`.

## What this demo leaves out

This is a demo with no server, so data lives in one browser: customers' phones, riders' phones and the dispatch laptop do not share orders with each other. A real setup needs a small server and database for that, plus a way to send new orders to riders' phones. There is no GPS tracking or map, no route planning and no SMS to customers. There are no staff or rider accounts, so anyone with the link can open every screen. There are no online or card payments; orders are cash on delivery or bank transfer that staff confirm by hand. Delivery fees, prices and the promised time are sample values that you set yourself.

## Need a custom version?

[Aymeetech](https://aymeetech.com) builds this kind of system for real businesses, with a real database, staff accounts, online payments, your own branding and support.

## FAQ

### What is a delivery dispatch system for a restaurant?

It is a screen that shows every delivery order and who is taking it. Staff see which orders are cooking, which are ready and waiting for a rider, and which are on the way, so no order is forgotten and riders are sent in a sensible order.

### How do riders get their orders?

When dispatch assigns an order, it shows on that rider's phone in the rider app with the address, the customer's number and the amount to collect. In this demo the rider app works in the same browser; a real setup needs a small server so each rider's phone gets the order.

### How is the delivery time worked out?

Each order records when it was placed, ready, picked up and delivered. Order to door is the time from placed to delivered, and the report splits it into kitchen, waiting for a rider and road time, and compares it with the promised time you set.

### Does it track riders on a map?

No. There is no GPS or map in this demo. The board shows each rider's status and orders, and the rider taps Picked up and Delivered, which gives the times for the report.

### How does it handle cash on delivery?

The rider app shows the amount to collect. After delivery the cash is counted against the rider, and when the rider hands it in, staff tap Take cash on the riders screen to record it.

### Can I set my own delivery areas and fees?

Yes. On the settings screen you add areas with a rough distance and your own delivery fee, and the customer picks their area when ordering. The demo fees and menu prices are made up.

### Is Food Delivery Dispatch free?

Yes. It is open source under the MIT license. You can use it, change it and use it for clients.

### Where is the data stored?

In your own browser (localStorage). Nothing is sent to a server, so the demo works offline, but data on one device is not shared with another device.

### Can I use it for a real business?

Use it to try the idea, show a client or start your own version. A real business usually needs a database, staff accounts and backups, which this demo leaves out on purpose.

### Can I get a custom version?

Yes. [Aymeetech](https://aymeetech.com) builds custom versions with a real database, staff accounts, online payments and your branding.

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Run `npm test` before you open a pull request.

## License

MIT. Made by [Muhammad Asim Saleem](https://www.asimsaleem.dev). More free projects: [asimcreative.github.io](https://asimcreative.github.io/).
