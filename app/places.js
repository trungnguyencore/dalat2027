window.PLACES_DATA = {
 "updated": "2026-12-19",
 "members": [
  {
   "id": "baoan",
   "name": "BAOAN"
  },
  {
   "id": "chis",
   "name": "CHIS"
  },
  {
   "id": "terry",
   "name": "TERRY"
  },
  {
   "id": "trunk",
   "name": "TRUNK"
  },
  {
   "id": "xaobo",
   "name": "XÀO BÒ"
  },
  {
   "id": "na",
   "name": "NA"
  }
 ],
 "dates": [
  "2027-01-12",
  "2027-01-13",
  "2027-01-14",
  "2027-01-15",
  "2027-01-16",
  "2027-01-17"
 ],
 "fixed": {
  "bus": 580,
  "bike": 225,
  "fuel": 75,
  "nights": 2,
  "buffer": 0.1,
  "min": 3000,
  "max": 4000
 },
 "zones": {
  "caudat": "Cầu Đất / Trại Mát (đông, 20–25 km)",
  "tanung": "Tà Nung (tây, 12–15 km)",
  "bac": "Phía bắc trung tâm (Đa Phú, Thiên Phúc Đức)",
  "tuyenlam": "Hồ Tuyền Lâm (nam, 7 km)",
  "tt": "Trung tâm (Hồ Xuân Hương, chợ)"
 },
 "dayZones": [
  "caudat",
  "tanung",
  "tuyenlam"
 ],
 "slots": [
  {
   "id": "dawn",
   "t": "5:00 – 7:00",
   "label": "Săn mây / bình minh",
   "cats": [
    "may"
   ]
  },
  {
   "id": "breakfast",
   "t": "7:30 – 8:30",
   "label": "Ăn sáng",
   "cats": [
    "an"
   ]
  },
  {
   "id": "morning",
   "t": "9:00 – 11:00",
   "label": "Check-in / cà phê",
   "cats": [
    "checkin",
    "cafe"
   ]
  },
  {
   "id": "lunch",
   "t": "11:30 – 13:00",
   "label": "Ăn trưa",
   "cats": [
    "an"
   ]
  },
  {
   "id": "afternoon",
   "t": "14:00 – 16:00",
   "label": "Cà phê chiều",
   "cats": [
    "cafe"
   ]
  },
  {
   "id": "sunset",
   "t": "16:30 – 18:00",
   "label": "Hoàng hôn / chụp ảnh",
   "cats": [
    "checkin",
    "cafe"
   ]
  },
  {
   "id": "dinner",
   "t": "18:30 – 20:30",
   "label": "Ăn tối",
   "cats": [
    "an",
    "nhau"
   ]
  },
  {
   "id": "night",
   "t": "21:00 – 23:30",
   "label": "Nhậu / chợ đêm",
   "cats": [
    "nhau"
   ]
  }
 ],
 "places": [
  {
   "id": "may-caudat",
   "name": "Đồi chè Cầu Đất (Cầu Đất Farm)",
   "cat": "may",
   "zone": "caudat",
   "slots": [
    "dawn"
   ],
   "open": "Săn mây 5:30–7:00; khu tham quan 7:30–17:00",
   "p": [
    0,
    90
   ],
   "new": null,
   "trust": 3,
   "note": "Miễn phí vào cổng, tour trà khoảng 90k. Có mặt trước 6:00.",
   "src": "https://mia.vn/cam-nang-du-lich/san-may-doi-che-cau-dat-19414"
  },
  {
   "id": "may-diffhouse",
   "name": "The Diff House's",
   "cat": "may",
   "zone": "caudat",
   "slots": [
    "dawn",
    "morning"
   ],
   "open": "Từ 5:00",
   "p": [
    20,
    50
   ],
   "new": null,
   "trust": 2,
   "note": "Quán săn mây ở Cầu Đất, có cầu săn mây riêng. Hợp để đi thẳng tới đây ngay khi xuống xe.",
   "src": "https://godalat.vn/en/quan-cafe-san-may-da-lat/"
  },
  {
   "id": "may-binhminhoi",
   "name": "Cà phê Bình Minh Ơi",
   "cat": "may",
   "zone": "caudat",
   "slots": [
    "dawn"
   ],
   "open": "Sáng sớm",
   "p": [
    40,
    70
   ],
   "new": null,
   "trust": 2,
   "note": "Được nhiều nguồn khen view đồi núi, mây.",
   "src": "https://agotourist.com/cafe-dep-o-da-lat/"
  },
  {
   "id": "may-giocaudat",
   "name": "Gió Cầu Đất Coffee",
   "cat": "may",
   "zone": "caudat",
   "slots": [
    "dawn",
    "morning"
   ],
   "open": "Sáng sớm",
   "p": [
    30,
    60
   ],
   "new": null,
   "trust": 2,
   "note": "View đồi chè + mây buổi sáng.",
   "src": "https://www.easygo.com.vn/cafe-san-may-da-lat"
  },
  {
   "id": "may-xuongrong",
   "name": "Cà phê Hoa Xương Rồng",
   "cat": "may",
   "zone": "tt",
   "slots": [
    "dawn",
    "afternoon"
   ],
   "open": "Từ 4:30",
   "p": [
    30,
    60
   ],
   "new": null,
   "trust": 3,
   "note": "Nhóm đã ghé năm 2024. Gần trung tâm, hợp làm dự phòng khi không muốn đi xa.",
   "src": "https://mia.vn/cam-nang-du-lich/top-quan-cafe-san-may-da-lat-21061"
  },
  {
   "id": "may-thienphucduc",
   "name": "Đồi Thiên Phúc Đức",
   "cat": "may",
   "zone": "bac",
   "slots": [
    "dawn",
    "sunset"
   ],
   "open": "Tự do",
   "p": [
    0,
    0
   ],
   "new": null,
   "trust": 3,
   "note": "Miễn phí. Đồi thông, có view săn mây gần trung tâm.",
   "src": "https://thuexedalat.org/top-12-diem-check-in-da-lat-mien-phi/"
  },
  {
   "id": "may-daphu",
   "name": "Đồi Đa Phú",
   "cat": "may",
   "zone": "bac",
   "slots": [
    "dawn",
    "sunset"
   ],
   "open": "Tự do",
   "p": [
    0,
    0
   ],
   "new": null,
   "trust": 2,
   "note": "Miễn phí, đường lên hơi khó, nên đi xe số.",
   "src": "https://www.vietjetair.com/vi/pages/cam-nang-du-lich-1640944806320/cac-dia-diem-san-may-da-lat-cuc-chill-cuc-chat-1669027331142"
  },
  {
   "id": "may-horizon",
   "name": "Horizon Coffee",
   "cat": "may",
   "zone": "tt",
   "slots": [
    "dawn",
    "night"
   ],
   "open": "Có nguồn ghi mở xuyên đêm",
   "p": [
    30,
    60
   ],
   "new": null,
   "trust": 1,
   "note": "Chỉ một nguồn ghi mở xuyên đêm, cần gọi hỏi trước.",
   "src": "https://www.easygo.com.vn/cafe-san-may-da-lat"
  },
  {
   "id": "cf-thanhthoi",
   "name": "Ngày Thảnh Thơi",
   "cat": "cafe",
   "zone": "tt",
   "slots": [
    "morning",
    "afternoon"
   ],
   "open": "Kiểm tra Maps",
   "p": [
    40,
    70
   ],
   "new": 2025,
   "trust": 1,
   "note": "Khai trương Tết 2025 theo video TikTok. Chưa có nhiều review, check ảnh khách chụp trước khi chọn.",
   "src": "https://www.tiktok.com/@latnoitravel/video/7464836472680549650"
  },
  {
   "id": "cf-chuyencuamo",
   "name": "Chuyện Của Mơ",
   "cat": "cafe",
   "zone": "tt",
   "slots": [
    "morning",
    "afternoon"
   ],
   "open": "Kiểm tra Maps",
   "p": [
    40,
    70
   ],
   "new": 2025,
   "trust": 1,
   "note": "Mới mở đầu 2025 theo TikTok. Vị trí cần kiểm tra trên Maps.",
   "src": "https://www.tiktok.com/@saigoncafedi/video/7460467981903023381"
  },
  {
   "id": "cf-dicungmua",
   "name": "Đi Cùng Mưa",
   "cat": "cafe",
   "zone": "tt",
   "slots": [
    "afternoon",
    "sunset"
   ],
   "open": "Kiểm tra Maps",
   "p": [
    40,
    70
   ],
   "new": 2025,
   "trust": 1,
   "note": "Mở khoảng tháng 4/2025. Video là giới thiệu khai trương, coi chừng seeding.",
   "src": "https://www.tiktok.com/@pumxalanh/video/7497506675721587976"
  },
  {
   "id": "cf-ollin",
   "name": "Ollin Cafe",
   "cat": "cafe",
   "zone": "tt",
   "slots": [
    "morning",
    "afternoon"
   ],
   "open": "Kiểm tra Maps",
   "p": [
    40,
    70
   ],
   "new": 2025,
   "trust": 1,
   "note": "Mở lại giữa 2025.",
   "src": "https://www.tiktok.com/@julepe.sheen/video/7519784621173705991"
  },
  {
   "id": "cf-thodia",
   "name": "Thổ Địa Đà Lạt",
   "cat": "cafe",
   "zone": "tt",
   "slots": [
    "afternoon",
    "sunset"
   ],
   "open": "Kiểm tra Maps",
   "p": [
    40,
    70
   ],
   "new": 2025,
   "trust": 1,
   "note": "Quán mới, view nhà lồng (nhà kính trồng hoa). Năm mở chưa xác nhận.",
   "src": "https://www.tiktok.com/@ghiendalat_official/video/7653078785176145172"
  },
  {
   "id": "cf-wildernest",
   "name": "The Wilder-nest Tà Nung",
   "cat": "cafe",
   "zone": "tanung",
   "slots": [
    "morning",
    "afternoon",
    "sunset"
   ],
   "open": "Ban ngày",
   "p": [
    50,
    90
   ],
   "new": null,
   "trust": 2,
   "note": "Quán view đồi núi Tà Nung, được gọi là quán mới. Hợp cho ngày đi Tà Nung.",
   "src": "https://wheres.vn/ca-phe-da-lat/"
  },
  {
   "id": "cf-gach",
   "name": "Gạch since 1988 (Tà Nung)",
   "cat": "cafe",
   "zone": "tanung",
   "slots": [
    "morning",
    "afternoon"
   ],
   "open": "Ban ngày",
   "p": [
    40,
    70
   ],
   "new": null,
   "trust": 2,
   "note": "Quán ở Tà Nung, nổi trên TikTok từ 2024.",
   "src": "https://www.tiktok.com/@pumxanhla/video/7372405650892049681"
  },
  {
   "id": "cf-maycoffee",
   "name": "Mây Coffee (Samten Hills)",
   "cat": "cafe",
   "zone": "tanung",
   "slots": [
    "morning",
    "afternoon"
   ],
   "open": "Ban ngày",
   "p": [
    50,
    90
   ],
   "new": null,
   "trust": 2,
   "note": "Bài giới thiệu đăng 3/2025. Nằm trong khu Samten Hills, có thể mất vé vào khu.",
   "src": "https://samtenhills.vn/may-coffee-da-lat/"
  },
  {
   "id": "cf-chiecla",
   "name": "Hoàng Hôn Chiều",
   "cat": "cafe",
   "zone": "tanung",
   "slots": [
    "sunset"
   ],
   "open": "Chiều",
   "p": [
    40,
    70
   ],
   "new": null,
   "trust": 2,
   "note": "Quán trên đồi lộng gió, ngắm hoàng hôn.",
   "src": "https://mia.vn/cam-nang-du-lich/top-quan-cafe-san-may-da-lat-21061"
  },
  {
   "id": "cf-kimochi",
   "name": "Kimochi Coffee",
   "cat": "cafe",
   "zone": "tt",
   "slots": [
    "morning",
    "afternoon"
   ],
   "open": "Ban ngày",
   "p": [
    40,
    70
   ],
   "new": null,
   "trust": 2,
   "note": "Sườn đồi gần trung tâm, ban công nhìn thung lũng thông.",
   "src": "https://mia.vn/cam-nang-du-lich/top-quan-cafe-san-may-da-lat-21061"
  },
  {
   "id": "cf-changvang",
   "name": "Chạng Vạng Coffee",
   "cat": "cafe",
   "zone": "tt",
   "slots": [
    "sunset"
   ],
   "open": "Chiều",
   "p": [
    40,
    70
   ],
   "new": null,
   "trust": 2,
   "note": "View hoàng hôn, mở từ 2024.",
   "src": "https://www.tiktok.com/@dalatreviewtattantat/video/7358064163219868946"
  },
  {
   "id": "cf-meli",
   "name": "Mêli Thư Quán",
   "cat": "cafe",
   "zone": "tt",
   "slots": [
    "morning",
    "afternoon"
   ],
   "open": "Ban ngày",
   "p": [
    40,
    60
   ],
   "new": null,
   "trust": 2,
   "rain": true,
   "note": "Hiệu sách cũ kiêm cà phê, trong nhà, hợp ngày mưa.",
   "src": "https://ohdidi.vn/blog/kinh-nghiem-du-lich/check-in-da-lat"
  },
  {
   "id": "an-banhcan",
   "name": "Bánh căn (khu Nhà Chung)",
   "cat": "an",
   "zone": "tt",
   "slots": [
    "breakfast"
   ],
   "open": "Sáng",
   "p": [
    40,
    70
   ],
   "new": null,
   "trust": 3,
   "note": "Năm 2024 nhóm ăn bánh căn hết 390k cho 6 người.",
   "src": ""
  },
  {
   "id": "an-xiumai",
   "name": "Bánh mì xíu mại Hồng",
   "cat": "an",
   "zone": "tt",
   "slots": [
    "breakfast"
   ],
   "open": "Sáng",
   "p": [
    20,
    30
   ],
   "new": null,
   "trust": 3,
   "note": "Quán lâu năm. Các nguồn ghi giá khác nhau (15–30k).",
   "src": "https://wikidulich.com/quan-an-ngon-o-da-lat.html"
  },
  {
   "id": "an-banhuot",
   "name": "Bánh ướt lòng gà Trang (Tăng Bạt Hổ)",
   "cat": "an",
   "zone": "tt",
   "slots": [
    "breakfast",
    "lunch"
   ],
   "open": "Sáng – trưa",
   "p": [
    35,
    110
   ],
   "new": null,
   "trust": 3,
   "note": "Năm 2024 nhóm ăn bánh ướt lòng gà hết 307k.",
   "src": "https://wikidulich.com/quan-an-ngon-o-da-lat.html"
  },
  {
   "id": "an-nembahung",
   "name": "Nem nướng Bà Hùng",
   "cat": "an",
   "zone": "tt",
   "slots": [
    "lunch",
    "breakfast"
   ],
   "open": "Sáng – chiều",
   "p": [
    35,
    50
   ],
   "new": null,
   "trust": 3,
   "note": "Quán lâu năm, giá rẻ.",
   "src": "https://wikidulich.com/quan-an-ngon-o-da-lat.html"
  },
  {
   "id": "an-banhcanh",
   "name": "Bánh canh Xuân An",
   "cat": "an",
   "zone": "tt",
   "slots": [
    "breakfast",
    "lunch"
   ],
   "open": "Sáng – trưa",
   "p": [
    30,
    50
   ],
   "new": null,
   "trust": 2,
   "note": "Nhóm giá rẻ.",
   "src": "https://dulichfun.com/quan-an-ngon-o-da-lat-noi-tieng-va-dong-khach.html"
  },
  {
   "id": "an-taongo",
   "name": "Lẩu gà lá é Tao Ngộ (11 Kim Đồng)",
   "cat": "an",
   "zone": "tt",
   "slots": [
    "dinner",
    "lunch"
   ],
   "open": "9:00 – 22:00",
   "p": [
    100,
    150
   ],
   "new": null,
   "trust": 3,
   "note": "Quán lâu năm, giá bình dân. Gọi thêm gà nướng lu, lòng gà xào nấm.",
   "src": "https://vinwonders.com/?p=103815"
  },
  {
   "id": "an-lau668",
   "name": "Lẩu gà lá é 668 (2B Chu Văn An)",
   "cat": "an",
   "zone": "tt",
   "slots": [
    "dinner"
   ],
   "open": "Chiều – tối",
   "p": [
    100,
    150
   ],
   "new": null,
   "trust": 2,
   "note": "Bình dân, ấm cúng.",
   "src": "https://mia.vn/cam-nang-du-lich/quan-lau-ga-la-e-da-lat-16285"
  },
  {
   "id": "an-banhtrang",
   "name": "Bánh tráng nướng (Dì Đinh / Hoàng Diệu)",
   "cat": "an",
   "zone": "tt",
   "slots": [
    "afternoon",
    "night"
   ],
   "open": "Chiều – tối",
   "p": [
    30,
    60
   ],
   "new": null,
   "trust": 3,
   "note": "Năm 2024 nhóm ăn bánh tráng hết 240–396k.",
   "src": ""
  },
  {
   "id": "an-ganuong",
   "name": "Gà nướng cơm lam Tà Nung",
   "cat": "an",
   "zone": "tanung",
   "slots": [
    "lunch"
   ],
   "open": "Trưa",
   "p": [
    100,
    150
   ],
   "new": null,
   "trust": 2,
   "note": "Ăn trưa ngay trong ngày đi Tà Nung.",
   "src": ""
  },
  {
   "id": "an-ramen",
   "name": "Quán ramen (đã ăn 2024)",
   "cat": "an",
   "zone": "tt",
   "slots": [
    "lunch"
   ],
   "open": "Trưa",
   "p": [
    90,
    120
   ],
   "new": null,
   "trust": 3,
   "note": "Năm 2024 nhóm ăn ramen hết 620k cho 6 người. Ghi tên quán vào đây nếu nhớ.",
   "src": ""
  },
  {
   "id": "nh-oc1c",
   "name": "Quán ốc 1C",
   "cat": "nhau",
   "zone": "tt",
   "slots": [
    "night",
    "dinner"
   ],
   "open": "Tối",
   "p": [
    100,
    180
   ],
   "new": null,
   "trust": 2,
   "note": "Nhậu bình dân.",
   "src": "https://toplist.vn/top-list/nhung-quan-nhau-khong-the-bo-qua-khi-di-du-lich-da-lat-30820.htm"
  },
  {
   "id": "nh-369",
   "name": "Quán nhậu khuya 369",
   "cat": "nhau",
   "zone": "tt",
   "slots": [
    "night"
   ],
   "open": "Đến khuya",
   "p": [
    100,
    180
   ],
   "new": null,
   "trust": 2,
   "note": "Mở muộn, bình dân.",
   "src": "https://toplist.vn/top-list/nhung-quan-nhau-khong-the-bo-qua-khi-di-du-lich-da-lat-30820.htm"
  },
  {
   "id": "nh-laude",
   "name": "Lẩu dê Tay Cầm Ngân (21/19A Trần Phú)",
   "cat": "nhau",
   "zone": "tt",
   "slots": [
    "dinner",
    "night"
   ],
   "open": "Tối",
   "p": [
    150,
    220
   ],
   "new": null,
   "trust": 2,
   "note": "Sườn dê nướng mắm, rau ăn kèm miễn phí.",
   "src": "https://vinwonders.com/vi/wonderpedia/news/quan-nhau-da-lat-ngon-nhat/"
  },
  {
   "id": "nh-homestay",
   "name": "Mua đồ về nhậu tại chỗ ở",
   "cat": "nhau",
   "zone": "tt",
   "slots": [
    "night"
   ],
   "open": "Tối",
   "p": [
    80,
    120
   ],
   "new": null,
   "trust": 3,
   "note": "Rẻ nhất. Mua ở chợ Đà Lạt hoặc siêu thị. Hỏi chủ nhà trước có cho nhậu không.",
   "src": ""
  },
  {
   "id": "nh-chodem",
   "name": "Chợ đêm Đà Lạt (ăn vặt)",
   "cat": "nhau",
   "zone": "tt",
   "slots": [
    "night"
   ],
   "open": "17:00 – 23:00",
   "p": [
    50,
    100
   ],
   "new": null,
   "trust": 3,
   "note": "Sữa đậu nành nóng, bánh tráng, xiên nướng. Hỏi giá trước khi gọi.",
   "src": ""
  },
  {
   "id": "ci-hxh",
   "name": "Hồ Xuân Hương",
   "cat": "checkin",
   "zone": "tt",
   "slots": [
    "morning",
    "sunset"
   ],
   "open": "Tự do",
   "p": [
    0,
    0
   ],
   "new": null,
   "trust": 3,
   "note": "Miễn phí. Tháng 1 có thể có mai anh đào quanh hồ. Năm 2024 nhóm chụp hoàng hôn ở đây.",
   "src": "https://mia.vn/cam-nang-du-lich/co-mot-mua-hoa-mai-anh-dao-da-lat-no-ro-khi-xuan-sang-11344"
  },
  {
   "id": "ci-lamvien",
   "name": "Quảng trường Lâm Viên",
   "cat": "checkin",
   "zone": "tt",
   "slots": [
    "sunset",
    "night"
   ],
   "open": "Tự do",
   "p": [
    0,
    0
   ],
   "new": null,
   "trust": 3,
   "note": "Miễn phí, ven hồ.",
   "src": "https://www.dulichdalat.city/cam-nang-du-lich/check-in-nhung-diem-du-lich-mien-phi-o-da-lat-trong-nam-2026.html"
  },
  {
   "id": "ci-linhphuoc",
   "name": "Chùa Linh Phước (chùa Ve Chai)",
   "cat": "checkin",
   "zone": "caudat",
   "slots": [
    "morning"
   ],
   "open": "Ban ngày",
   "p": [
    0,
    0
   ],
   "new": null,
   "trust": 3,
   "note": "Miễn phí, ở Trại Mát, tiện đường về từ Cầu Đất. Ăn mặc lịch sự.",
   "src": "https://www.traveloka.com/vi-vn/explore/destination/gns-dia-diem-check-in-da-lat-mien-phi/305854"
  },
  {
   "id": "ci-truclam",
   "name": "Thiền viện Trúc Lâm + Hồ Tuyền Lâm",
   "cat": "checkin",
   "zone": "tuyenlam",
   "slots": [
    "morning",
    "sunset"
   ],
   "open": "Ban ngày",
   "p": [
    0,
    0
   ],
   "new": null,
   "trust": 3,
   "note": "Miễn phí (cáp treo tính riêng). Tháng 1 có mai anh đào quanh hồ Tuyền Lâm.",
   "src": ""
  },
  {
   "id": "ci-cogiang",
   "name": "Đường Cô Giang (biệt thự Pháp)",
   "cat": "checkin",
   "zone": "tt",
   "slots": [
    "morning",
    "afternoon"
   ],
   "open": "Tự do",
   "p": [
    0,
    0
   ],
   "new": null,
   "trust": 2,
   "note": "Yên tĩnh, chụp ảnh phong cách cổ.",
   "src": "https://ohdidi.vn/blog/kinh-nghiem-du-lich/check-in-da-lat"
  },
  {
   "id": "ci-robin",
   "name": "Đồi Robin",
   "cat": "checkin",
   "zone": "tuyenlam",
   "slots": [
    "morning",
    "sunset"
   ],
   "open": "Ban ngày",
   "p": [
    0,
    100
   ],
   "new": null,
   "trust": 2,
   "note": "View toàn thành phố. Đi cáp treo thì tốn thêm tiền.",
   "src": "https://ohdidi.vn/blog/kinh-nghiem-du-lich/check-in-da-lat"
  },
  {
   "id": "ci-nuivoi",
   "name": "Núi Voi (trekking)",
   "cat": "checkin",
   "zone": "tanung",
   "slots": [
    "morning"
   ],
   "open": "Sáng",
   "p": [
    0,
    0
   ],
   "new": null,
   "trust": 2,
   "note": "Miễn phí, leo khoảng 2 tiếng. Chỉ chọn nếu cả nhóm còn sức.",
   "src": "https://thuexedalat.org/top-12-diem-check-in-da-lat-mien-phi/"
  },
  {
   "id": "ci-lactiengioi",
   "name": "Lạc Tiên Giới",
   "cat": "checkin",
   "zone": "tt",
   "slots": [
    "morning",
    "afternoon"
   ],
   "open": "Ban ngày",
   "p": [
    0,
    100
   ],
   "new": 2025,
   "trust": 1,
   "note": "Được gọi là điểm mới. Có thể thu phí chụp hình, hỏi trước.",
   "src": "https://vinwonders.com/vi/wonderpedia/news/dia-diem-check-in-moi-o-da-lat/"
  },
  {
   "id": "ci-vanthanh",
   "name": "Vạn Thành Hill",
   "cat": "checkin",
   "zone": "tt",
   "slots": [
    "sunset"
   ],
   "open": "Kiểm tra Maps",
   "p": [
    0,
    50
   ],
   "new": 2025,
   "trust": 1,
   "note": "Được gọi là điểm mới. Chưa rõ có thu phí không.",
   "src": "https://vinwonders.com/vi/wonderpedia/news/dia-diem-check-in-moi-o-da-lat/"
  },
  {
   "id": "ci-voanh",
   "name": "Đồi Vô Ảnh",
   "cat": "checkin",
   "zone": "tt",
   "slots": [
    "sunset"
   ],
   "open": "Kiểm tra Maps",
   "p": [
    0,
    50
   ],
   "new": 2025,
   "trust": 1,
   "note": "Được gọi là điểm mới. Chưa rõ có thu phí không.",
   "src": "https://vinwonders.com/vi/wonderpedia/news/dia-diem-check-in-moi-o-da-lat/"
  },
  {
   "id": "o-abc",
   "name": "Homestay ABC (dorm 6 người)",
   "cat": "o",
   "zone": "tt",
   "slots": [],
   "open": "Nhận phòng 14:00",
   "p": [
    90,
    90
   ],
   "new": null,
   "trust": 1,
   "note": "Một blog ghi 540k/đêm cho dorm 6 người (khoảng 90k/người), chưa rõ năm. Hỏi giá tháng 1/2027.",
   "src": "https://mytour.vn/vi/blog/bai-viet/ghim-ngay-10-homestay-da-lat-sang-xin-min-gia-chi-duoi-500k.html"
  },
  {
   "id": "o-lanha",
   "name": "Homestay Là Nhà",
   "cat": "o",
   "zone": "tt",
   "slots": [],
   "open": "Nhận phòng 14:00",
   "p": [
    120,
    150
   ],
   "new": null,
   "trust": 1,
   "note": "Dorm từ 120k/người theo blog. Hỏi giá thực tế.",
   "src": "https://mytour.vn/vi/blog/bai-viet/ghim-ngay-10-homestay-da-lat-sang-xin-min-gia-chi-duoi-500k.html"
  },
  {
   "id": "o-tre",
   "name": "Tre's House Homestay",
   "cat": "o",
   "zone": "tt",
   "slots": [],
   "open": "Nhận phòng 14:00",
   "p": [
    150,
    150
   ],
   "new": null,
   "trust": 1,
   "note": "Dorm 150k/người theo blog.",
   "src": "https://mytour.vn/vi/blog/bai-viet/ghim-ngay-10-homestay-da-lat-sang-xin-min-gia-chi-duoi-500k.html"
  },
  {
   "id": "o-bika",
   "name": "BIKA Hostel and Dorm",
   "cat": "o",
   "zone": "tt",
   "slots": [],
   "open": "Nhận phòng 14:00",
   "p": [
    90,
    130
   ],
   "new": null,
   "trust": 2,
   "note": "Có trên Hostelworld, giá dorm rất rẻ. Xem review gần đây về nước nóng.",
   "src": "https://www.hostelworld.com/st/hostels/asia/vietnam/da-lat"
  },
  {
   "id": "o-bell",
   "name": "Bell Dalat Hostel (phòng gia đình 6–10 người)",
   "cat": "o",
   "zone": "tt",
   "slots": [],
   "open": "Nhận phòng 14:00",
   "p": [
    150,
    200
   ],
   "new": null,
   "trust": 2,
   "note": "Phòng riêng cho cả nhóm trên Airbnb, riêng tư hơn dorm.",
   "src": "https://airbnb.com/dalat-vietnam/stays/hostels"
  }
 ],
 "checklist": [
  {
   "id": "c-avail",
   "g": "Trước chuyến",
   "t": "Cả 6 người tick lịch rảnh 12–17/1"
  },
  {
   "id": "c-vote",
   "g": "Trước chuyến",
   "t": "Vote địa điểm, chốt timeline"
  },
  {
   "id": "c-fund",
   "g": "Trước chuyến",
   "t": "Mỗi người chuyển quỹ chung (đề xuất 1,5 triệu trước)"
  },
  {
   "id": "c-bus",
   "g": "Trước chuyến",
   "t": "Đặt vé xe đi và về (580k/người)"
  },
  {
   "id": "c-stay",
   "g": "Trước chuyến",
   "t": "Đặt chỗ ở, hỏi gửi đồ sớm lúc 5–6 giờ sáng"
  },
  {
   "id": "c-bike",
   "g": "Trước chuyến",
   "t": "Đặt 3 xe máy giao tại bến xe hoặc chỗ ở"
  },
  {
   "id": "c-review",
   "g": "Trước chuyến",
   "t": "1 tuần trước: check lại review và giá các quán đã chọn"
  },
  {
   "id": "c-weather",
   "g": "Trước chuyến",
   "t": "2 ngày trước: xem dự báo mây và mưa"
  },
  {
   "id": "p-cccd",
   "g": "Đồ mang theo",
   "t": "CCCD + bằng lái xe máy (ít nhất 3 người)"
  },
  {
   "id": "p-coat",
   "g": "Đồ mang theo",
   "t": "Áo khoác dày, găng tay, khăn, tất (sáng 10–14°C)"
  },
  {
   "id": "p-rain",
   "g": "Đồ mang theo",
   "t": "Áo mưa mỏng"
  },
  {
   "id": "p-power",
   "g": "Đồ mang theo",
   "t": "Sạc dự phòng + dây sạc"
  },
  {
   "id": "p-camera",
   "g": "Đồ mang theo",
   "t": "Máy ảnh (2024 thuê 860k, cọc 4 triệu)"
  },
  {
   "id": "p-med",
   "g": "Đồ mang theo",
   "t": "Thuốc say xe, cảm, đau bụng"
  },
  {
   "id": "p-lip",
   "g": "Đồ mang theo",
   "t": "Son dưỡng, kem dưỡng (trời khô)"
  },
  {
   "id": "d-fuel",
   "g": "Tại Đà Lạt",
   "t": "Đổ xăng đầy trước khi đi Cầu Đất hoặc Tà Nung"
  },
  {
   "id": "d-cash",
   "g": "Tại Đà Lạt",
   "t": "Giữ tiền mặt cho quán nhỏ và chợ đêm"
  },
  {
   "id": "d-split",
   "g": "Tại Đà Lạt",
   "t": "Ghi mọi khoản chi vào tab Chia tiền ngay trong ngày"
  },
  {
   "id": "d-checkout",
   "g": "Tại Đà Lạt",
   "t": "Ngày cuối: trả phòng, gửi đồ, trả xe trước giờ lên xe"
  }
 ],
 "rain": [
  "Mêli Thư Quán hoặc quán cà phê trong nhà",
  "Chợ Đà Lạt: ăn vặt, mua đặc sản",
  "Lẩu gà lá é hoặc lẩu dê, ngồi lâu cũng được",
  "Về chỗ ở chơi game, nấu ăn",
  "Không có mây: đổi sang ngắm bình minh ở Đồi Thiên Phúc Đức gần trung tâm, ngủ thêm 1 tiếng"
 ],
 "seeding": [
  "Lọc review 'Mới nhất', xem các review trong 3 tháng gần đây",
  "Ưu tiên review có ảnh khách tự chụp (đồ ăn ăn dở, góc thật), không phải ảnh quán đăng",
  "Có review 2–3 sao chê cụ thể (giá, phục vụ) là dấu hiệu tốt; toàn 5 sao một câu là đáng ngờ",
  "Mở profile người review: tài khoản chỉ có 1–2 review là đáng ngờ",
  "Số review tăng vọt ngay sau khai trương thường là chạy review",
  "Đối chiếu group Facebook địa phương và TikTok cá nhân, bỏ qua video có 'hợp tác' hoặc mã giảm giá"
 ]
};
