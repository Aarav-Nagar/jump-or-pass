// Copied from design/sample.json. jump and pass are its placeholder chances of clearing the next bar or higher.
const MOMENTS = [
 {
  "comp": "2024 European Championships",
  "event": "HJ",
  "sex": "M",
  "athlete": "Gianmarco Tamberi",
  "heights": [
   2.17,
   2.22,
   2.26,
   2.29,
   2.31,
   2.33,
   2.34,
   2.37,
   2.39,
   2.41
  ],
  "at": 5,
  "before": [
   "-",
   "o",
   "xo",
   "xxo",
   "o",
   "xx",
   "",
   "",
   "",
   ""
  ],
  "after": [
   "-",
   "o",
   "xo",
   "xxo",
   "o",
   "xx-",
   "o",
   "o",
   "r",
   ""
  ],
  "jump": 0.031,
  "pass": 0.069,
  "rivals": [
   [
    "Vladyslav Lavskyy",
    2.29
   ],
   [
    "Oleh Doroshchuk",
    2.26
   ],
   [
    "Thomas Carmoy",
    2.26
   ],
   [
    "Jan Štefela",
    2.26
   ],
   [
    "Stefano Sottile",
    2.22
   ],
   [
    "Norbert Kobielski",
    2.22
   ],
   [
    "Manuel Lando",
    2.22
   ]
  ]
 },
 {
  "comp": "2020 Olympic",
  "event": "HJ",
  "sex": "M",
  "athlete": "Maksim Nedasekau",
  "heights": [
   2.19,
   2.24,
   2.27,
   2.3,
   2.33,
   2.35,
   2.37,
   2.39
  ],
  "at": 5,
  "before": [
   "xo",
   "o",
   "o",
   "o",
   "o",
   "x",
   "",
   ""
  ],
  "after": [
   "xo",
   "o",
   "o",
   "o",
   "o",
   "x-",
   "o",
   "xxx"
  ],
  "jump": 0.122,
  "pass": 0.216,
  "rivals": [
   [
    "Mutaz Essa Barshim",
    2.37
   ],
   [
    "Gianmarco Tamberi",
    2.37
   ],
   [
    "Woo Sang-hyeok",
    2.35
   ],
   [
    "Brandon Starc",
    2.35
   ],
   [
    "Mikhail Akimenko",
    2.33
   ],
   [
    "JuVaughn Harrison",
    2.33
   ],
   [
    "Django Lovett",
    2.3
   ]
  ]
 },
 {
  "comp": "2022 European Championships",
  "event": "PV",
  "sex": "W",
  "athlete": "Wilma Murto",
  "heights": [
   4.25,
   4.4,
   4.55,
   4.65,
   4.7,
   4.75,
   4.8,
   4.85,
   4.9
  ],
  "at": 4,
  "before": [
   "-",
   "o",
   "xo",
   "xo",
   "x",
   "",
   "",
   "",
   ""
  ],
  "after": [
   "-",
   "o",
   "xo",
   "xo",
   "x-",
   "o",
   "o",
   "xo",
   "r"
  ],
  "jump": 0.136,
  "pass": 0.227,
  "rivals": [
   [
    "Katerina Stefanidi",
    4.75
   ],
   [
    "Tina Šutej",
    4.75
   ],
   [
    "Caroline Bonde Holm",
    4.55
   ],
   [
    "Angelica Moser",
    4.55
   ],
   [
    "Marie-Julie Bonnin",
    4.55
   ],
   [
    "Roberta Bruni",
    4.55
   ],
   [
    "Molly Caudery",
    4.55
   ]
  ]
 },
 {
  "comp": "2009 World Championships",
  "event": "PV",
  "sex": "M",
  "athlete": "Steven Hooker",
  "heights": [
   5.5,
   5.65,
   5.75,
   5.8,
   5.85,
   5.9,
   5.95
  ],
  "at": 4,
  "before": [
   "-",
   "-",
   "-",
   "-",
   "x",
   "",
   ""
  ],
  "after": [
   "-",
   "-",
   "-",
   "-",
   "x-",
   "o",
   "-"
  ],
  "jump": 0.64,
  "pass": 0.709,
  "rivals": [
   [
    "Romain Mesnil",
    5.85
   ],
   [
    "Renaud Lavillenie",
    5.8
   ],
   [
    "Maksym Mazuryk",
    5.75
   ],
   [
    "Aleksandr Gripich",
    5.75
   ],
   [
    "Damiel Dossévi",
    5.75
   ],
   [
    "Alexander Straub",
    5.65
   ],
   [
    "Giuseppe Gibilisco",
    5.65
   ]
  ]
 },
 {
  "comp": "2020 Olympic",
  "event": "HJ",
  "sex": "M",
  "athlete": "Woo Sang-hyeok",
  "heights": [
   2.19,
   2.24,
   2.27,
   2.3,
   2.33,
   2.35,
   2.37,
   2.39
  ],
  "at": 6,
  "before": [
   "o",
   "o",
   "o",
   "o",
   "xo",
   "o",
   "x",
   ""
  ],
  "after": [
   "o",
   "o",
   "o",
   "o",
   "xo",
   "o",
   "x-",
   "xx"
  ],
  "jump": 0.113,
  "pass": 0.205,
  "rivals": [
   [
    "Mutaz Essa Barshim",
    2.37
   ],
   [
    "Gianmarco Tamberi",
    2.37
   ],
   [
    "Maksim Nedasekau",
    2.37
   ],
   [
    "Brandon Starc",
    2.35
   ],
   [
    "Mikhail Akimenko",
    2.33
   ],
   [
    "JuVaughn Harrison",
    2.33
   ],
   [
    "Django Lovett",
    2.3
   ]
  ]
 },
 {
  "comp": "2024 World Indoor Championships",
  "event": "HJ",
  "sex": "M",
  "athlete": "Hamish Kerr",
  "heights": [
   2.15,
   2.2,
   2.24,
   2.28,
   2.31,
   2.34,
   2.36
  ],
  "at": 5,
  "before": [
   "o",
   "o",
   "o",
   "o",
   "o",
   "x",
   ""
  ],
  "after": [
   "o",
   "o",
   "o",
   "o",
   "o",
   "x-",
   "xo"
  ],
  "jump": 0.157,
  "pass": 0.26,
  "rivals": [
   [
    "Shelby McEwen",
    2.28
   ],
   [
    "Woo Sang-hyeok",
    2.28
   ],
   [
    "Oleh Doroshchuk",
    2.24
   ],
   [
    "Jan Štefela",
    2.24
   ],
   [
    "Vernon Turner",
    2.24
   ],
   [
    "Norbert Kobielski",
    2.24
   ],
   [
    "Edgar Rivera",
    2.2
   ]
  ]
 }
];
