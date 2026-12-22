import json, hashlib

src = json.load(open('tools/places_src.json', encoding='utf-8'))
geo = json.load(open('tools/coords.json', encoding='utf-8'))

def jit(pid, s=0.004):
    h = int(hashlib.md5(pid.encode()).hexdigest(), 16)
    return ((h % 2000) / 1000 - 1) * s, (((h // 2000) % 2000) / 1000 - 1) * s

BASE = {
    'tt': (11.9434, 108.4372),
    'caudat': (11.8847, 108.5633),
    'tanung': (11.9190, 108.3790),
    'tuyenlam': (11.9000, 108.4300),
    'bac': (11.9821, 108.4041),
}

# Tọa độ xác thực từ OpenStreetMap / địa chỉ thật (lọc bỏ các match sai)
EXACT = {
    'bus': geo['bus'],
    'may-caudat': geo['may-caudat'],
    'may-caugo': geo.get('may-caugo'),
    'may-honbo': geo.get('may-honbo'),
    'may-dankia': geo.get('may-dankia'),
    'may-daphu': {'lat': 11.9821, 'lng': 108.4041},
    'may-xuongrong': geo.get('may-xuongrong'),
    'cf-gocctung': {'lat': 11.919865, 'lng': 108.441974},
    'cf-lululola': geo.get('cf-lululola'),
    'cf-kimochi': geo.get('cf-kimochi'),
    'cf-meli': geo.get('cf-meli'),
    'cf-changvang': {'lat': 11.93012, 'lng': 108.46315},
    'cf-tung': geo.get('cf-tung'),
    'cf-laviet': geo.get('cf-laviet'),
    'cf-still': geo.get('cf-still'),
    'cf-ancafe': geo.get('cf-ancafe'),
    'cf-cheoveooo': geo.get('cf-cheoveooo'),
    'cf-tuimoto': geo.get('cf-tuimoto'),
    'cf-melinh': geo.get('cf-melinh'),
    'cf-intheforest': geo.get('cf-intheforest'),
    'cf-doimotnguoi': geo.get('cf-doimotnguoi'),
    'an-banhcan': geo.get('an-banhcan'),
    'an-xiumai': geo.get('an-xiumai'),
    'an-banhuot': geo.get('an-banhuot'),
    'an-nembahung': geo.get('an-nembahung'),
    'an-banhcanh': {'lat': 11.93595, 'lng': 108.43855},  # 15A Nhà Chung
    'an-taongo': geo.get('an-taongo'),
    'an-lau668': geo.get('an-lau668'),
    'an-banhtrang': geo.get('an-banhtrang'),
    'an-banhcanle': geo.get('an-banhcanle'),
    'an-banhcanthuy': geo.get('an-banhcanthuy'),
    'an-banhuotlong': geo.get('an-banhuotlong'),
    'an-xiumaihd': geo.get('an-xiumaihd'),
    'an-phobang': geo.get('an-phobang'),
    'an-bunbocong': geo.get('an-bunbocong'),
    'an-banhminga': geo.get('an-banhminga'),
    'an-kembo': geo.get('an-kembo'),
    'an-suadaunanh': geo.get('an-suadaunanh'),
    'an-chehe': geo.get('an-chehe'),
    'nh-laude': geo.get('nh-laude'),
    'nh-oc1c': geo.get('nh-oc1c'),
    'nh-chodem': geo.get('chodem'),
    'nh-laubobatoa': geo.get('nh-laubobatoa'),
    'nh-oc33': geo.get('nh-oc33'),
    'nh-cuduc': geo.get('nh-cuduc'),
    'ci-hxh': {'lat': 11.9429, 'lng': 108.4447},
    'ci-lamvien': geo.get('ci-lamvien'),
    'ci-tuyenlam': geo.get('ci-tuyenlam'),
    'ci-cogiang': geo.get('ci-cogiang'),
    'ci-robin': geo.get('ci-robin'),
    'ci-gadalat': geo.get('ci-gadalat'),
    'ci-datanla': geo.get('ci-datanla'),
    'ci-linhphuoc': geo.get('ci-linhphuoc'),
    'ci-xomleo': geo.get('ci-xomleo'),
    'ci-dinh3': geo.get('ci-dinh3'),
    'ci-nhathoconga': geo.get('ci-nhathoconga'),
    'o-bika': geo.get('o-bika'),
    'o-bell': geo.get('o-bell'),
    'o-sochomestay': {'lat': 11.94945, 'lng': 108.43285},  # 252 Hai Bà Trưng
    'o-tutuhouse': {'lat': 11.94785, 'lng': 108.43395},    # Hẻm 211 Hai Bà Trưng
    'o-ocuamuathu': geo.get('o-ocuamuathu'),
    'o-dalatnote': geo.get('o-dalatnote'),
}

# Lọc bỏ các điểm seeding TikTok khai trương, điểm thiếu xác thực (trust=1) và các điểm đã loại
DROP = {
    'ci-nuivoi', 'ci-linhphuoc', 'ci-truclam', 'cf-maycoffee', 'nh-homestay',
    'an-ramen', 'ci-lactiengioi', 'ci-vanthanh', 'ci-voanh',
    # Lọc seeding / thiếu xác thực
    'cf-thanhthoi', 'cf-chuyencuamo', 'cf-dicungmua', 'cf-ollin', 'cf-thodia',
    'cf-lungchung', 'cf-buivanngo', 'may-horizon',
    'o-abc', 'o-lanha', 'o-tre',
}

places = []
for p in src['places']:
    if p['id'] in DROP:
        continue
    places.append(dict(p))

def add(**k):
    places.append(k)

# ---- Điểm cốt lõi giữ lại & bổ sung chi tiết ----
add(id='cf-gocctung', name='Tiệm cà phê Góc của Tùng', cat='cafe', zone='tt', open='14:00 – 21:00', p=[40, 70], new=None, trust=2,
    note='Hẻm 32 đường 3 Tháng 4, đầu đèo Prenn. Ngắm hoàng hôn nhìn xuống thành phố, nhóm đã chọn.',
    src='https://mia.vn/cam-nang-du-lich/tiem-ca-phe-goc-cua-tung-22224', link='https://maps.app.goo.gl/BSyN4fcSfpFHDkVC6')
add(id='cf-lululola', name='Lululola Coffee+ (Đầu đèo Prenn)', cat='cafe', zone='tt', open='8:00 – 22:00', p=[50, 90], new=None, trust=2,
    note='Cùng cụm đường 3/4 với Góc của Tùng, view đồi thông & đèo Prenn thoáng rộng.',
    src='https://toplist.vn/top-list/quan-ca-phe-view-dep-va-chat-nhat-da-lat-12080.htm')
add(id='ci-tuyenlam', name='Hồ Tuyền Lâm', cat='checkin', zone='tuyenlam', open='Tự do', p=[0, 0], new=None, trust=3,
    note='Miễn phí tham quan, đường ven hồ cực đẹp để chạy xe máy. Tháng 1 thường có mai anh đào quanh hồ.',
    src='https://mia.vn/cam-nang-du-lich/co-mot-mua-hoa-mai-anh-dao-da-lat-no-ro-khi-xuan-sang-11344')
add(id='an-banhcan', name='Bánh căn Nhà Chung', cat='an', zone='tt', open='6:30 – 11:00', p=[40, 70], new=None, trust=3,
    note='Đường Nhà Chung gần trung tâm. Năm 2024 nhóm 6 người ăn hết 390k, nóng giòn dễ ăn sáng sớm.', src='')
add(id='nh-chodem', name='Chợ đêm Đà Lạt (ăn vặt)', cat='nhau', zone='tt', open='17:00 – 23:00', p=[50, 100], new=None, trust=2,
    note='Đi dạo ăn vặt bánh tráng, sữa đậu nành, xiên nướng. Luôn hỏi giá trước khi gọi để tránh chặt chém.', src='')

# ---- Săn mây (đã lọc tự nhiên & uy tín) ----
add(id='may-honbo', name='Đỉnh Hòn Bồ (Phường 12)', cat='may', zone='caudat', open='Tự do (đẹp nhất 4:30 – 6:30)', p=[0, 0], new=None, trust=3,
    note='Đồi tự nhiên miễn phí phía sau làng hoa Thái Phiên: sáng sớm săn biển mây & nhìn thung lũng nhà kính lên đèn. Đường đất dốc nên đi xe số.',
    src='https://lamdongtours.com')
add(id='may-caugo', name='Cầu Gỗ Săn Mây Cầu Đất', cat='may', zone='caudat', open='4:30 – 9:00', p=[80, 120], new=None, trust=3,
    note='Sàn gỗ săn mây chuyên dụng trên đồi chè Cầu Đất (Xuân Trường), lối đi an toàn, có cà phê nóng cho nhóm tới từ 4h30.',
    src='https://langthangdalat.com')
add(id='may-dankia', name='Đồi Trọc – Hồ Đan Kia (Suối Vàng)', cat='may', zone='bac', open='Tự do', p=[0, 0], new=None, trust=3,
    note='Khu đồi thông hoang sơ quanh hồ Suối Vàng, không thu vé, yên tĩnh hơn khu trung tâm. Sáng sớm sương mù là đà mặt hồ rất đẹp.',
    src='https://saigonstartravel.com')

# ---- Cà phê chất lượng thật, lâu năm, không seeding TikTok ----
add(id='cf-tung', name='Cà phê Tùng (6 Khu Hòa Bình)', cat='cafe', zone='tt', open='7:00 – 21:30', p=[35, 55], new=None, trust=3, rain=True,
    note='Quán di sản từ cuối thập niên 1950 ngay trung tâm. Cà phê phin đậm, sữa chua phô mai, nhạc Trịnh — hoàn toàn không seeding.',
    src='https://mia.vn')
add(id='cf-laviet', name='Là Việt Coffee (200 Nguyễn Công Trứ)', cat='cafe', zone='tt', open='7:00 – 22:00', p=[45, 80], new=None, trust=3, rain=True,
    note='Xưởng rang xay specialty Arabica Cầu Đất uy tín nhất Đà Lạt. Không gian rộng kiểu xưởng, tập trung hoàn toàn vào chất lượng hạt.',
    src='https://caonguyentourist.com')
add(id='cf-still', name='Still Cafe (59 Nguyễn Trãi)', cat='cafe', zone='tt', open='8:00 – 21:30', p=[45, 75], new=None, trust=3, rain=True,
    note='Tổ hợp nhà gỗ sân vườn phong cách Nhật gần Ga Đà Lạt, giữ phong độ nhiều năm. Yên tĩnh, hợp ngồi chiều hoặc trú mưa nhẹ.',
    src='https://vietinsiders.com')
add(id='cf-ancafe', name='An Café (63Bis Ba Tháng Hai)', cat='cafe', zone='tt', open='7:00 – 22:00', p=[45, 80], new=None, trust=3, rain=True,
    note='Quán sân vườn xanh lâu năm cách chợ 450m, không gian thoáng rộng dễ ngồi nhóm 6 người, đồ uống & đồ ăn sáng ổn định.',
    src='https://mia.vn')
add(id='cf-cheoveooo', name='Tiệm cà phê Cheo Veooo (Hẻm Dã Chiến)', cat='cafe', zone='caudat', open='7:30 – 19:30', p=[50, 75], new=None, trust=3, w='sunset',
    note='116 Hùng Vương, hẻm Dã Chiến (tuyến Trại Mát). Nhà gỗ mộc nhìn thẳng thung lũng ngắm hoàng hôn thật; quán nhỏ nên đi trước 16:00.',
    src='https://hdvlocal.com')
add(id='cf-tuimoto', name='Tiệm cà phê Túi Mơ To (Hẻm 31 Sào Nam)', cat='cafe', zone='caudat', open='7:45 – 21:45', p=[55, 85], new=None, trust=3,
    note='Sân vườn cúc họa mi & nhà kính retro hoạt động bền vững nhiều năm hướng Trại Mát, rất tiện ghép tuyến Cầu Đất.',
    src='https://vinpearl.com')
add(id='cf-melinh', name='Mê Linh Coffee Garden (Tà Nung)', cat='cafe', zone='tanung', open='7:00 – 18:00', p=[55, 95], new=None, trust=3,
    note='Quán lâu năm uy tín nhất cung đèo Tà Nung, view 360° xuống hồ & đồi cà phê, có khu rang xay cà phê nguyên chất.',
    src='https://mia.vn')
add(id='cf-intheforest', name='In The Forest (86/7 Khe Sanh)', cat='cafe', zone='tt', open='8:00 – 21:00', p=[50, 80], new=None, trust=3,
    note='Nhà gỗ mộc nằm lọt thỏm giữa rừng thông đường Khe Sanh (hướng đèo Mimosa), tách biệt yên tĩnh, không quảng cáo ồn ào.',
    src='https://mia.vn')
add(id='cf-doimotnguoi', name='Đợi Một Người (Hẻm 63 Đèo Prenn)', cat='cafe', zone='tuyenlam', open='8:00 – 20:00', p=[55, 85], new=None, trust=3,
    note='Nhà kính giữa mặt hồ ẩn mình trong rừng thông hướng Tuyền Lâm – đèo Prenn, không gian chữa lành ổn định nhiều năm.',
    src='https://hdvlocal.com')

# ---- Ăn uống: quán địa phương lâu năm, dân Đà Lạt ăn thật ----
add(id='an-banhcanle', name='Bánh căn Cô Lệ (27/44 Yersin)', cat='an', zone='tt', open='7:00 – 10:30', p=[35, 55], new=None, trust=3, w='breakfast',
    note='Quán hẻm lâu năm cực được lòng dân bản địa. Bánh đổ nóng giòn liên tục, đa dạng nhân, mắm xíu mại vừa miệng, giá bình dân.',
    src='https://eholiday.vn')
add(id='an-banhcanthuy', name='Bánh căn Cô Thúy (Ấp Ánh Sáng)', cat='an', zone='tt', open='6:30 – 11:00', p=[35, 55], new=None, trust=3, w='breakfast',
    note='Quán ruột khu Ấp Ánh Sáng, hầu như không chạy quảng cáo, chủ yếu bán khách quen. Nhân trứng cút lòng đào & bò rất ngon.',
    src='https://kenh14.vn')
add(id='an-banhuotlong', name='Bánh ướt lòng gà Long (202 Phan Đình Phùng)', cat='an', zone='tt', open='7:00 – 18:00', p=[40, 65], new=None, trust=3, w='breakfast',
    note='Thịt gà ta chắc ngọt (không phải gà bở), bánh ướt nóng dẻo, nước mắm trộn chuẩn vị lâu năm.',
    src='https://eholiday.vn')
add(id='an-xiumaihd', name='Bánh mì xíu mại Bé Linh (26–37 Hoàng Diệu)', cat='an', zone='tt', open='6:00 – 10:30', p=[25, 40], new=None, trust=3, w='breakfast',
    note='Xíu mại chén nóng kèm da heo, chả lụa, bánh mì giòn (cơ sở 37 Hoàng Diệu rộng hơn cho nhóm 6 người). Nên đi sớm kẻo hết.',
    src='https://mia.vn')
add(id='an-phobang', name='Phở Bằng (18 Nguyễn Văn Trỗi)', cat='an', zone='tt', open='6:30 – 21:00', p=[45, 65], new=None, trust=3, w='breakfast',
    note='Quán phở ruột của người Đà Lạt lâu năm: nước dùng hầm xương thanh ngọt tự nhiên, không bị ngọt đường kiểu du lịch.',
    src='https://mia.vn')
add(id='an-bunbocong', name='Bún bò Công (14 Phù Đổng Thiên Vương)', cat='an', zone='tt', open='6:00 – 21:00', p=[45, 65], new=None, trust=3, w='lunch',
    note='Tô đầy đặn, nước dùng đậm đà mùi sả ớt ăn sáng hoặc trưa lạnh cực hợp, giá niêm yết ổn định nhiều năm.',
    src='https://dalat.vn')
add(id='an-banhminga', name='Bánh mì Nga (22 Ba Tháng Hai)', cat='an', zone='tt', open='6:00 – 11:00', p=[20, 35], new=None, trust=3, w='breakfast',
    note='Xe bánh mì lâu đời dân Đà Lạt khen nhiều nhờ pate nhà làm & nước sốt béo thơm; cực tiện mua mang đi ăn nhanh.',
    src='https://mia.vn')
add(id='an-kembo', name='Kem bơ Thanh Thảo (76 Nguyễn Văn Trỗi)', cat='an', zone='tt', open='7:00 – 22:00', p=[30, 50], new=None, trust=3, w='day',
    note='Tiệm kem bơ sáp đặc sánh kết hợp kem dừa lâu đời bậc nhất trung tâm Đà Lạt, giá rõ ràng.',
    src='https://mia.vn')
add(id='an-suadaunanh', name='Sữa đậu nành Hoa Sữa (64 Tăng Bạt Hổ)', cat='an', zone='tt', open='16:00 – 23:00', p=[15, 35], new=None, trust=3, w='night',
    note='Sữa đậu nành / đậu xanh / đậu phộng nóng ăn kèm bánh ngọt vỉa hè cách chợ 50m, đặc sản buổi tối Đà Lạt.',
    src='https://hdvlocal.com')
add(id='an-chehe', name='Chè Hé (11A Ba Tháng Hai)', cat='an', zone='tt', open='15:00 – 21:30', p=[15, 30], new=None, trust=3, w='day',
    note='Quán chè nóng lâu năm sát tiệm bánh Liên Hoa (chè trôi nước, chè bắp, chè đậu), bình dân và ấm bụng chiều tối.',
    src='https://hdvlocal.com')

# ---- Nhậu / Lẩu / Nướng uy tín lâu năm ----
add(id='nh-laubobatoa', name='Lẩu bò Ba Toa Quán Gỗ (29/1 Hoàng Diệu)', cat='nhau', zone='tt', open='10:00 – 21:30', p=[120, 180], new=None, trust=3, w='dinner',
    note='Quán gốc lâu năm ở cuối hẻm sát bờ kênh (nhìn kỹ bảng tránh nhầm quán nhái). Thịt bò gân nạm cắt dày, chấm chao béo chuẩn vị.',
    src='https://mia.vn')
add(id='nh-oc33', name='Ốc nhồi thịt 33 (33 Hai Bà Trưng)', cat='nhau', zone='tt', open='10:00 – 21:30', p=[120, 180], new=None, trust=3, w='dinner',
    note='Thố ốc bươu nhồi thịt giữ nóng trên bếp than chấm mắm gừng sả cay, có thêm bò nướng & lẩu đuôi bò cho nhóm 6 người.',
    src='https://caonguyentourist.com')
add(id='nh-cuduc', name='Nướng ngói Cu Đức (6A Nguyễn Lương Bằng)', cat='nhau', zone='tt', open='10:00 – 22:00', p=[150, 220], new=None, trust=3, w='dinner',
    note='Quán nướng ngói lâu năm không ám khói, thịt bò/heo/hải sản ướp đậm đà, giá rõ ràng không vẽ vời kiểu quán nướng TikTok.',
    src='https://mia.vn')

# ---- Check-in / Tham quan: di tích & cảnh quan thật ----
add(id='ci-gadalat', name='Ga Đà Lạt (1 Quang Trung)', cat='checkin', zone='tt', open='7:00 – 17:30', p=[50, 50], new=None, trust=3,
    note='Nhà ga xe lửa cổ nhất Đông Dương (1938), đầu máy hơi nước cổ và tuyến tàu đi Trại Mát. Kiến trúc Pháp – Tây Nguyên cực đẹp.',
    src='https://agotourist.com')
add(id='ci-datanla', name='Thác Datanla (Đèo Prenn)', cat='checkin', zone='tuyenlam', open='7:15 – 17:00', p=[80, 250], new=None, trust=3,
    note='Vé vào cổng 80k, có máng trượt xuyên rừng thông Alpine Coaster (tính phí riêng ~110–250k). Rất tiện ghép ngày đi Hồ Tuyền Lâm.',
    src='https://letsflytravel.vn')
add(id='ci-linhphuoc', name='Chùa Linh Phước – Chùa Ve Chai (Trại Mát)', cat='checkin', zone='caudat', open='7:00 – 17:00', p=[0, 0], new=None, trust=3,
    note='120 Tự Phước (Trại Mát), miễn phí vào cổng. Kiến trúc khảm sành sứ độc nhất, nằm ngay cung đường về từ Đồi chè Cầu Đất.',
    src='https://letsflytravel.vn')
add(id='ci-xomleo', name='Dốc Xóm Lèo (Trại Mát)', cat='checkin', zone='caudat', open='15:00 – 19:30', p=[0, 0], new=None, trust=3, w='sunset',
    note='Khu quy hoạch Huỳnh Tấn Phát (Trại Mát). Con dốc dân cư miễn phí ngắm hoàng hôn & thung lũng nhà kính Thái Phiên lên đèn.',
    src='https://mia.vn')
add(id='ci-dinh3', name='Dinh Bảo Đại – Dinh III (1 Triệu Việt Vương)', cat='checkin', zone='tt', open='7:00 – 17:30', p=[40, 40], new=None, trust=3,
    note='Biệt điện mùa hè nguyên bản của vua Bảo Đại giữa đồi thông, giữ nguyên nội thất lịch sử, khuôn viên yên tĩnh.',
    src='https://hdvlocal.com')
add(id='ci-nhathoconga', name='Nhà thờ Con Gà (15 Trần Phú)', cat='checkin', zone='tt', open='5:30 – 18:30', p=[0, 0], new=None, trust=3,
    note='Nhà thờ Chính tòa Đà Lạt kiến trúc Roman cổ ngay trung tâm, miễn phí tham quan, cực tiện ghé ngang buổi sáng hoặc chiều.',
    src='https://mia.vn')

# ---- Chỗ ở / Homestay sạch đẹp, uy tín cho nhóm 6 người ----
add(id='o-sochomestay', name='Sóc Homestay (252 Hai Bà Trưng)', cat='o', zone='tt', open='Nhận phòng 14:00', p=[200, 265], new=None, trust=3,
    note='Cách chợ 1.2km, gần khu ăn uống Hai Bà Trưng. Có phòng lớn/bungalow cho nhóm 6 (~1.2–1.6tr/đêm), có bếp chung & sân BBQ.',
    src='https://donatourist.com')
add(id='o-ocuamuathu', name='Ô Cửa Mùa Thu Homestay (27Q Lê Hồng Phong)', cat='o', zone='tt', open='Nhận phòng 14:00', p=[170, 250], new=None, trust=3,
    note='Cách chợ 5 phút chạy xe, yên tĩnh, phòng gia đình sạch thơm kiểu vintage (~1.0–1.5tr/đêm cho cả nhóm 6).',
    src='https://zoomtravel.vn')
add(id='o-tutuhouse', name='Tutu House (Hẻm 211 Hai Bà Trưng)', cat='o', zone='tt', open='Nhận phòng 14:00', p=[150, 235], new=None, trust=3,
    note='Hẻm an ninh yên tĩnh gần trung tâm, có Family Room ban công rộng thoáng (~900k–1.4tr/đêm cho nhóm 6).',
    src='https://greensm.com')
add(id='o-dalatnote', name='Dalat Note Hostel (3R/2 Thông Thiên Học)', cat='o', zone='tt', open='Nhận phòng 14:00', p=[120, 170], new=None, trust=3,
    note='Gần trung tâm P.2, điểm cao trên Booking. Có phòng gia đình hoặc trọn dorm 6 người (~700k–1tr/đêm), nhớ xác nhận WC khép kín.',
    src='https://booking.com')

# Tinh chỉnh thông tin một số điểm cũ giữ lại cho chuẩn xác hơn
PATCH = {
    'an-banhcan': {'name': 'Bánh căn Nhà Chung', 'open': '6:30 – 11:00', 'trust': 3,
                   'note': 'Đường Nhà Chung gần trung tâm. Năm 2024 nhóm 6 người ăn hết 390k, nóng giòn dễ ăn sáng sớm.'},
    'an-banhcanh': {'name': 'Bánh canh Xuân An (15A Nhà Chung)', 'open': '7:00 – 15:00', 'trust': 3,
                    'note': 'Quán lâu năm dân bản địa cực chuộng (bánh canh chả cá, giò heo, mì Quảng), nước dùng đậm đà chuẩn vị.'},
    'an-banhtrang': {'name': 'Bánh tráng nướng Dì Đinh (26 Hoàng Diệu)', 'open': '13:30 – 20:30', 'trust': 3,
                     'note': 'Quán bánh tráng nướng uy tín nhất đường Hoàng Diệu, không gian rộng, topping đầy đặn, giá minh bạch.'},
    'an-taongo': {'name': 'Lẩu gà lá é Tao Ngộ (11 Kim Đồng / 3/4)', 'open': '9:00 – 22:00', 'trust': 3},
    'an-banhuot': {'name': 'Bánh ướt lòng gà Trang (15F Tăng Bạt Hổ)', 'open': '7:00 – 19:00', 'trust': 3},
    'an-xiumai': {'name': 'Bánh mì xíu mại Hồng (72 Yersin)', 'open': '6:00 – 10:30', 'trust': 3},
    'an-nembahung': {'name': 'Nem nướng Bà Hùng (328 Phan Đình Phùng)', 'open': '10:30 – 21:00', 'trust': 3},
    'nh-laude': {'name': 'Lẩu dê Tay Cầm Ngân (21/19A Trần Phú)', 'open': '11:00 – 22:00', 'trust': 3},
    'may-thienphucduc': {'lat': 11.9870, 'lng': 108.4265, 'approx': False},
}

seen = set()
out = []
for p in places:
    if p['id'] in seen:
        continue
    seen.add(p['id'])
    if p['id'] == 'cf-chiecla':
        p['name'] = 'Hoàng Hôn Chiều'
    if p['id'] in PATCH:
        p.update(PATCH[p['id']])
    e = EXACT.get(p['id'])
    if e and isinstance(e, dict) and e.get('lat'):
        p['lat'], p['lng'] = round(e['lat'], 6), round(e['lng'], 6)
        p['approx'] = False
    elif 'lat' not in p or 'lng' not in p:
        b = BASE.get(p['zone'], BASE['tt'])
        j = jit(p['id'], 0.006 if p['zone'] == 'tt' else 0.012)
        p['lat'], p['lng'] = round(b[0] + j[0], 5), round(b[1] + j[1], 5)
        p['approx'] = True
    # khung giờ mặc định (giữ nếu đã chỉ định rõ)
    if not p.get('w'):
        c = p['cat']
        p['w'] = 'dawn' if c == 'may' else {'an': 'lunch', 'nhau': 'night'}.get(c, 'day')
        if p['id'] in ('an-xiumai', 'an-banhcan', 'an-banhuot', 'an-banhcanh'):
            p['w'] = 'breakfast'
        if p['id'] in ('an-taongo', 'an-lau668', 'nh-laude'):
            p['w'] = 'dinner'
        if p['id'] in ('cf-gocctung', 'cf-chiecla', 'cf-changvang'):
            p['w'] = 'sunset'
        if p['id'] in ('nh-chodem',):
            p['w'] = 'night'
    p.pop('slots', None)
    out.append(p)

# Sắp xếp: theo nhóm hợp lý, chỗ ở cuối
CAT_ORDER = {'may': 0, 'cafe': 1, 'an': 2, 'nhau': 3, 'checkin': 4, 'o': 5}
out.sort(key=lambda p: (CAT_ORDER.get(p['cat'], 9), -(p.get('trust') or 0), p['name']))

bus = {'id': 'bus', 'name': 'Bến xe liên tỉnh Đà Lạt', 'lat': geo['bus']['lat'], 'lng': geo['bus']['lng']}
data = {
    'updated': '2026-12-23',
    'members': src['members'],
    'dates': ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16'],
    'fixed': src['fixed'],
    'zones': src['zones'],
    'bus': bus,
    'center': {'lat': 11.9434, 'lng': 108.4372, 'name': 'Chợ Đà Lạt (tạm, khi chưa chốt chỗ ở)'},
    'places': out,
    'rain': src['rain'],
    'plan': {
        'd1': {'start': 'home', 'startT': 180, 'stops': [
            {'id': 'may-caudat', 'w': 'dawn'}, {'id': 'cf-tuimoto', 'w': 'day'},
            {'id': 'an-banhcanle', 'w': 'breakfast'}, {'id': 'an-lau668', 'w': 'dinner'},
        ]},
        'd2': {'start': 'home', 'startT': 480, 'stops': [
            {'id': 'an-banhcanh', 'w': 'breakfast'}, {'id': 'ci-tuyenlam', 'w': 'day'},
            {'id': 'cf-gocctung', 'w': 'sunset'},
        ]},
        'd3': {'start': 'home', 'startT': 480, 'stops': [
            {'id': 'an-xiumaihd', 'w': 'breakfast'}, {'id': 'cf-melinh', 'w': 'day'},
            {'id': 'an-ganuong', 'w': 'lunch'},
        ]},
    },
}

ids = {p['id'] for p in out}
for d in data['plan'].values():
    for s in d['stops']:
        assert s['id'] in ids, f"Missing plan stop: {s}"

js = 'window.DATA = ' + json.dumps(data, ensure_ascii=False, indent=1).replace('<', '\\u003c') + ';\n'
open('data.js', 'w', encoding='utf-8').write(js)

by_cat = {}
for p in out:
    by_cat[p['cat']] = by_cat.get(p['cat'], 0) + 1
print(f"Built {len(out)} places ({sum(p['approx'] for p in out)} approx, {sum(p['trust']==1 for p in out)} trust1) | by_cat={by_cat}")
