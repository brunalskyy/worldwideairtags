/* =========================================================
   EVERY TRACKER AND EVERY TRIP LIVES HERE
   (index.html and trackers.html both read this file)

   New trip for a tracker?  Add it at the TOP of that tracker's
   "journeys" list. The old one becomes a previous journey by itself.

   journey.status: "moving" | "back" | "done"
   progress: 0 to 100 (how far along the trip is)
   update.type: "hl" (good) | "bad" | "" (normal)
   update.date: "YYYY-MM-DDTHH:MM" so they sort properly
   update.major: true/false = who gets emailed. Left out: "hl" and "bad" count as major
   After changing updates run: node build-updates.js
   tracker.idle: what to show when it isn't travelling
   home: true = also shown on the front page
   ========================================================= */
/* the email updates web address (from Google Apps Script). Empty = sign-up form stays hidden */
const UPDATES_URL = "https://script.google.com/macros/s/AKfycby7zqLKjwEvJB9gZfZxLzcS9e89Y-m-7qC4ahXW9qqqK0pz-LlCo2J4vAc9b1sGnzN-/exec";

/* every place used in "from" and "to", so the map knows where to put it.
   build-updates.js stops with an error if one is missing, so no journey gets left off the map */
const PLACES = {
  "London, UK": { name: "London", lat: 51.51, lon: -0.13 },
  "Apple Park, Cupertino": { name: "Cupertino", lat: 37.33, lon: -122.01 },
  "Łódź, Poland": { name: "Łódź", lat: 51.76, lon: 19.46 },
  "Apeldoorn, Netherlands": { name: "Apeldoorn", lat: 52.21, lon: 5.97 }
};

const DEVICES = [
  {
    id: "ID-004", name: "AirTag", kind: "Apple AirTag", app: "Find My", home: true,
    about: "My first official Apple AirTag.",
    journeys: [
      {
        name: "AirTag to Apple Park", from: "London, UK", to: "Apple Park, Cupertino", km: 8637, icon: "🍎",
        status: "moving", statusText: "On its way", progress: 91, carrier: "Royal Mail International Tracked",
        updates: [
          { date: "2026-12-23T09:15", title: "Postage booked",
            text: "Royal Mail International Tracked to John Ternus, Apple's CEO, at 1 Apple Park Way. A letter goes inside asking for it to be sent back." },
          { date: "2026-12-25T11:59", title: "Posted in the postbox", type: "hl",
            text: "Dropped in the postbox on Christmas Day. Still in London, with 8,637 km to go to Apple Park.",
            img: "img/2026-12-25-airtag-london.jpg" },
          { date: "2026-12-29T17:32", title: "Left my area in the courier's van", type: "hl", major: false,
            text: "After four days in the postbox over Christmas, it got picked up and has left my area. It's now in Wandsworth, London.",
            img: "img/apple-2026-12-29-left.jpg" },
          { date: "2026-12-29T18:55", title: "Please, not Evri", major: false,
            text: "It drove right past two Evri locations in South London. It's with Royal Mail, so it's safe. Probably.",
            img: "img/apple-2026-12-29-evri.jpg" },
          { date: "2026-12-29T20:27", title: "Arrived at Mount Pleasant Mail Centre", type: "hl",
            text: "It's at one of Royal Mail's most famous sorting offices, in central London. The Postal Museum is right next door.",
            img: "img/apple-2026-12-29-mount-pleasant.jpg" },
          { date: "2026-12-29T23:26", title: "Heathrow International Distribution Centre", major: false,
            text: "The last big sorting centre before it leaves the UK. Royal Mail's own tracking caught up 38 minutes later.",
            img: "img/apple-2026-12-29-heathrow.jpg" },
          { date: "2026-12-30T14:54", title: "At the gate", type: "hl", major: false,
            text: "Next to the planes at Heathrow Terminal 2. A flight to Los Angeles was parked in the same spot, and it took off at 15:38.",
            img: "img/apple-2026-12-30-gate.jpg" },
          { date: "2026-12-31T06:15", title: "Landed in Los Angeles", type: "hl",
            text: "It's in America! Royal Mail still says it's leaving the UK, and the US post office is still waiting for it.",
            img: "img/apple-2026-12-31-la.jpg" },
          { date: "2027-01-01T08:43", title: "Over to the US post", type: "hl", major: false,
            text: "It moved down the road, to what looks like the airport building where the US post office checks mail from abroad. Royal Mail has just noticed it's in America, a day late.",
            img: "img/apple-2027-01-01-la-mail.jpg" },
          { date: "2027-01-01T15:59", title: "At US customs", type: "hl", major: false,
            text: "After six hours of nothing, it turned up in Torrance, just south of the airport. That's where US customs checks the mail from abroad. Now they decide if it can go to Apple.",
            img: "img/apple-2027-01-01-customs.jpg" },
          { date: "2027-01-02T08:10", title: "Left customs", type: "hl", major: false,
            text: "It's out of the customs building! Just after midnight in LA, it turned up at the huge mail center where the US post sorts parcels. Next it should head north, towards Apple.",
            img: "img/apple-2027-01-02-bell.jpg" }
        ]
      }
    ]
  },
  {
    id: "ID-001", name: "UGREEN card", kind: "UGREEN card tracker", app: "Samsung Find", home: true,
    about: "A tracker the size of a bank card.",
    journeys: [
      {
        name: "Samsung tracker to Poland", from: "London, UK", to: "Łódź, Poland", km: 1450, icon: "🇵🇱",
        status: "back", statusText: "Returned", progress: 100, carrier: "Evri International",
        updates: [
          { date: "2026-12-21T21:09", title: "Collected by Evri",
            text: "A New Year card for my grandma in Łódź, with a tracker card hidden inside." },
          { date: "2026-12-22T12:00", title: "Two days in the van",
            text: "The tracker showed it riding around in the courier's van for two days. Evri's own tracking just said \"collected\"." },
          { date: "2026-12-23T23:04", title: "Evri depot, Weybridge",
            text: "Spotted by a nearby Galaxy phone at the depot, before Evri's tracking even updated.",
            img: "img/2026-12-23-id001-weybridge.jpg" },
          { date: "2026-12-24T05:22", title: "Return to sender", type: "bad",
            text: "Most likely the X-ray spotted the battery. Evri International doesn't take trackers, so it got sent back." },
          { date: "2026-12-27T16:12", title: "Back home, plot twist", type: "hl",
            text: "The tracker came back safe, and my grandma visited the UK so she got her card by hand. Lesson learned: Royal Mail for trackers abroad.",
            img: "img/2026-12-27-id001-home.jpg" }
        ]
      }
    ]
  },
  { id: "ID-002", name: "Tag 1", kind: "Tracker tag", app: "", about: "Ready for its first trip.", idle: "Waiting for a trip", journeys: [] },
  { id: "ID-003", name: "Tag 2", kind: "Tracker tag", app: "", about: "Ready for its first trip.", idle: "Waiting for a trip", journeys: [] },
  {
    id: "OLD-NL", name: "Nederland", kind: "AliExpress tracker, 77p", app: "Find My", retired: true, idle: "Retired",
    about: "A 77p tracker from AliExpress that went to AirTag Alex and came all the way back.",
    journeys: [
      {
        name: "Back to London", from: "Apeldoorn, Netherlands", to: "London, UK", km: 439, icon: "🇬🇧",
        status: "done", statusText: "Made it", progress: 100, carrier: "PostNL",
        updates: [
          { date: "2026-01-17T10:42", title: "Posted by AirTag Alex", type: "hl", text: "Alex dropped it in a PostNL postbox and sent it back to me.", img: "img/nl-2026-01-17-postbox.jpg" },
          { date: "2026-01-19T11:52", title: "Deventer", text: "First stop on the way home." },
          { date: "2026-01-22T03:22", title: "The Hague", text: "At the international mail centre at three in the morning.", img: "img/nl-2026-01-22-hague.jpg" },
          { date: "2026-01-22T16:11", title: "Back in England", type: "hl", text: "Next to Heathrow the same afternoon.", img: "img/nl-2026-01-22-slough.jpg" },
          { date: "2026-01-22T22:06", title: "North West London", text: "On the road late at night." },
          { date: "2026-01-23T06:58", title: "London mail centre", type: "hl", text: "At the mail centre in Hounslow, almost home." }
        ]
      },
      {
        name: "To AirTag Alex", from: "London, UK", to: "Apeldoorn, Netherlands", km: 439, icon: "🇳🇱",
        status: "done", statusText: "Arrived", progress: 100, carrier: "Royal Mail International Standard",
        updates: [
          { date: "2026-01-02T12:17", title: "On the move", text: "The tracker cost 77p. The postage cost £3.40." },
          { date: "2026-01-03T07:39", title: "Heathrow", text: "At Royal Mail's international sorting centre the next morning.", img: "img/nl-2026-01-03-heathrow.jpg" },
          { date: "2026-01-05T07:39", title: "The Hague", type: "hl", text: "It's in the Netherlands, at the international mail centre. Then heavy snow slowed all the post down.", img: "img/nl-2026-01-05-hague.jpg" },
          { date: "2026-01-08T18:49", title: "Amsterdam", text: "Moving again after three days.", img: "img/nl-2026-01-08-amsterdam.jpg" },
          { date: "2026-01-09T06:51", title: "Zwolle", text: "Only about 30 km from Alex." },
          { date: "2026-01-10T07:19", title: "Assen, the wrong way", type: "bad", text: "It went north instead of south.", img: "img/nl-2026-01-10-assen.jpg" },
          { date: "2026-01-10T11:32", title: "Beilen, the wrong town", type: "bad", text: "It went round the same few streets for two days. Someone's house? A delivery truck? Nobody knows.", img: "img/nl-2026-01-10-beilen.jpg" },
          { date: "2026-01-12T15:30", title: "Back to Assen, then Zwolle", type: "hl", text: "It got sent back into the post, going the right way this time.", img: "img/nl-2026-01-12-zwolle.jpg" },
          { date: "2026-01-13T11:17", title: "Wrong delivery sticker", text: "PostNL put a sticker on it that means: fix this, send it to the right person. Someone ticked the box by hand.", img: "img/nl-2026-01-13-sticker.jpg" },
          { date: "2026-01-13T15:34", title: "Alex got it", type: "hl", text: "Eleven days after it set off. Here it is next to a British toaster.", img: "img/nl-2026-01-13-arrived.jpg" }
        ]
      }
    ]
  },
  {
    id: "OLD-PL", name: "Polska", kind: "AliExpress tracker", app: "Find My", retired: true, idle: "Retired",
    about: "The first tracker I sent to Poland.",
    journeys: [
      {
        name: "To Łódź", from: "London, UK", to: "Łódź, Poland", km: 1450, icon: "🇵🇱",
        status: "done", statusText: "Collected", progress: 100, carrier: "Royal Mail International Tracked",
        updates: [
          { date: "2025-12-31T12:47", title: "Off it goes", text: "Through London and into the mail centre in Hounslow by the evening." },
          { date: "2026-01-01T13:22", title: "Stuck at the mail centre", text: "Sat there over New Year." },
          { date: "2026-01-03T07:36", title: "Heathrow", text: "Finally at the airport.", img: "img/pl-2026-01-03-heathrow.jpg" },
          { date: "2026-01-04T08:01", title: "Warsaw", type: "hl", text: "Landed in Poland, next to the cargo terminal.", img: "img/pl-2026-01-04-warsaw.jpg" },
          { date: "2026-01-05T04:02", title: "Warsaw sorting centre", text: "At the Poczta Polska sorting centre at four in the morning.", img: "img/pl-2026-01-05-warsaw.jpg" },
          { date: "2026-01-07T20:23", title: "On the A2 motorway", text: "Driving to Łódź, and it got there the same night.", img: "img/pl-2026-01-07-a2.jpg" },
          { date: "2026-01-11T13:02", title: "At the post office", type: "hl", text: "It had to be picked up in person, with 10 zł to pay for a gift." }
        ]
      }
    ]
  }
];

/* the front page shows each tracker's newest trip */
const TRACKERS = DEVICES.filter(d => d.home && d.journeys.length)
  .map(d => ({ ...d.journeys[0], id: d.id, tracker: d.kind, app: d.app, more: d.journeys.length }));
