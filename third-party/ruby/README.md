# Ruby 3.3.8 Big5-UAO table provenance

`big5-uao-tbl.rb` is copied from Ruby tag `v3_3_8`, path
`enc/trans/big5-uao-tbl.rb`, SHA-256
`0df109a29faadef504c4339b07adb81951c4ebfad129419570a5b0b5592e99cb`.
The accompanying upstream `COPYING`, `BSDL`, and `LEGAL` notices are retained
verbatim; hashes respectively are `967586d538a28955ec2541910cf63c5ac345fcdea94bfb1f1705a1f6eb36bcbb`,
`36a9a6e7347214bbba599a412617204e65bff065dcbe5c46f5cb454c80de9eb0`, and
`e849b28d324423e636a3e6bc5d583cdaf4bd046c2b20872c53886b612d01a4a1`.

The Ruby assignment table is parsed as data by
`scripts/build-big5-uao-profile.js`; the Ruby source is never evaluated. The
generated `app/big5/data/ruby-uao-v1.json` contains the mapping pairs and the
project's ten independently defined picker byte keys. The Ruby license permits
the 2-clause BSDL route; the table is not among the exceptions named in `LEGAL`.
All original license and notice files remain alongside the source table.
