const dns = require("node:dns");

dns.resolveSrv("_mongodb._tcp.mytra.gkpgcom.mongodb.net", (err, records) => {
  console.log(err);
  console.log(records);
});