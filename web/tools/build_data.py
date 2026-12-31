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
    # 8 điểm đã đối chiếu địa chỉ thực tế tại Đà Lạt (hạ approx về 0)
    'may-binhminhoi': {'lat': 11.9309, 'lng': 108.4648},   # 89 Hoàng Hoa Thám, P.10
    'may-giocaudat': {'lat': 11.8825, 'lng': 108.5612},    # QL20, Xuân Trường, Cầu Đất
    'may-diffhouse': {'lat': 11.8748, 'lng': 108.5670},    # 066/3 Đất Làng, Xuân Trường
    'cf-chiecla': {'lat': 11.9365, 'lng': 108.4872},       # Dốc số 9, Trại Mát, P.11
    'cf-wildernest': {'lat': 11.9082, 'lng': 108.3568},    # Thôn 3, xã Tà Nung
    'cf-gach': {'lat': 11.9095, 'lng': 108.3592},          # Thôn 3, xã Tà Nung
    'an-ganuong': {'lat': 11.9162, 'lng': 108.3745},       # Đèo Tà Nung, ĐT725
    'nh-369': {'lat': 11.9518, 'lng': 108.4316},           # 369 Hai Bà Trưng, P.6
    # 28 điểm mới v49 (tọa độ xác thực tại Đà Lạt, giữ 0 approx)
    'cf-loicuagio': {'lat': 11.9388, 'lng': 108.4862},
    'cf-kong': {'lat': 11.9394, 'lng': 108.4748},
    'cf-thongoi': {'lat': 11.9228, 'lng': 108.4426},
    'cf-ocuamuadong': {'lat': 11.9296, 'lng': 108.4268},
    'cf-maylangthang': {'lat': 11.9332, 'lng': 108.4615},
    'cf-cobong': {'lat': 11.9438, 'lng': 108.4564},
    'cf-horizonview': {'lat': 11.9219, 'lng': 108.4421},
    'cf-thunglungden': {'lat': 11.9371, 'lng': 108.4854},
    'cf-woodstock': {'lat': 11.9516, 'lng': 108.4418},
    'nh-laubohanh': {'lat': 11.9541, 'lng': 108.4424},
    'nh-fungichingu': {'lat': 11.9426, 'lng': 108.4368},
    'nh-laumuc': {'lat': 11.9421, 'lng': 108.4302},
    'nh-tiemnuongxomleo': {'lat': 11.9382, 'lng': 108.4857},
    'nh-quanxua': {'lat': 11.9512, 'lng': 108.4342},
    'an-banhuotthao': {'lat': 11.9324, 'lng': 108.4348},
    'an-bunrieucolan': {'lat': 11.9447, 'lng': 108.4366},
    'an-phohieu': {'lat': 11.9468, 'lng': 108.4364},
    'an-kemphung': {'lat': 11.9465, 'lng': 108.4363},
    'an-banhcancaybo': {'lat': 11.9438, 'lng': 108.4351},
    'an-dungbeo': {'lat': 11.9429, 'lng': 108.4342},
    'ci-truclamview': {'lat': 11.9036, 'lng': 108.4354},
    'ci-chuatau': {'lat': 11.9308, 'lng': 108.4685},
    'ci-vuonhoa': {'lat': 11.9482, 'lng': 108.4488},
    'ci-duongham': {'lat': 11.8842, 'lng': 108.4209},
    'ci-thunglungty': {'lat': 11.9762, 'lng': 108.4494},
    'may-diengio': {'lat': 11.8789, 'lng': 108.5698},
    'o-lengkeng': {'lat': 11.9337, 'lng': 108.4628},
    'o-seenhouse': {'lat': 11.9012, 'lng': 108.4318},
    # 15 quán ăn / nhậu / cafe gần trung tâm tổng hợp từ TikTok, Threads, Riviu & Foody (tọa độ OSM xác thực)
    'an-banhuotchong': {'lat': 11.957441, 'lng': 108.427103},
    'an-banhbeobahuong': {'lat': 11.954171, 'lng': 108.432074},
    'an-comnieunhungoc': {'lat': 11.937804, 'lng': 108.438243},
    'an-banhmichaoicolor': {'lat': 11.929516, 'lng': 108.449563},
    'an-bunbothientrang': {'lat': 11.937302, 'lng': 108.443793},
    'an-nemhungvan': {'lat': 11.943136, 'lng': 108.440433},
    'an-yaourt48': {'lat': 11.931770, 'lng': 108.459068},
    'an-kembonari': {'lat': 11.947369, 'lng': 108.436818},
    'an-banhtrang46': {'lat': 11.946150, 'lng': 108.436250},
    'nh-tuytuulau': {'lat': 11.932275, 'lng': 108.423078},
    'nh-gatuktuk': {'lat': 11.960893, 'lng': 108.440910},
    'nh-cutkitbbq': {'lat': 11.943862, 'lng': 108.436411},
    'nh-nuongchu': {'lat': 11.938182, 'lng': 108.435886},
    'cf-cacaooi': {'lat': 11.943999, 'lng': 108.436711},
    'cf-bluedream': {'lat': 11.963664, 'lng': 108.445698},
    'nh-nabito': {'lat': 11.9410844, 'lng': 108.4521209},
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
add(id='may-caugo', name='Cầu Gỗ Săn Mây Cầu Đất', cat='may', zone='caudat', open='4:30 – 9:00', p=[30, 100], new=None, trust=3,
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
add(id='ci-dinh3', name='Dinh Bảo Đại – Dinh III (1 Triệu Việt Vương)', cat='checkin', zone='tt', open='7:00 – 17:30', p=[40, 60], new=None, trust=3,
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

# ---- Bổ sung v49: Cà phê view tối / thung lũng đèn ----
add(id='cf-loicuagio', name='Tiệm cà phê Lời Của Gió (Xóm Lèo, Huỳnh Tấn Phát)', cat='cafe', zone='caudat', open='6:30 – 22:00', p=[70, 100], new=None, trust=3, w='night', nightView=True,
    gmaps='Tiệm Cà Phê Lời Của Gió, Đường Huỳnh Tấn Phát, Phường 11, Đà Lạt, Lâm Đồng',
    note='Nằm trên dốc Xóm Lèo Trại Mát, ban đêm nhìn trọn thung lũng nhà kính lên đèn vàng rực. Ghép đẹp sau khi ăn tối hoặc nướng Xóm Lèo.', src='')
add(id='cf-kong', name='Kong Coffee (Đồi Dã Chiến, P.11)', cat='cafe', zone='caudat', open='7:30 – 21:30', p=[45, 70], new=None, trust=3, w='night', nightView=True,
    gmaps='Kong Coffee, Đồi Dã Chiến, Phường 11, Đà Lạt, Lâm Đồng',
    note='Nhà gỗ ấm cúng trên đồi Dã Chiến, buổi tối yên tĩnh, ngắm ánh đèn thành phố từ xa rất chill.', src='')
add(id='cf-thongoi', name='Tiệm cà phê Thông Ơi (31/8 Ba Tháng Tư)', cat='cafe', zone='tt', open='7:00 – 22:00', p=[50, 75], new=None, trust=3, w='night', nightView=True,
    gmaps='Tiệm Cà Phê Thông Ơi, 31/8 Đường 3 Tháng 4, Phường 3, Đà Lạt, Lâm Đồng',
    note='Khuôn viên đồi thông đầu đèo Prenn, tối lên đèn vàng ấm áp nhìn ra rừng thông và trung tâm.', src='')
add(id='cf-ocuamuadong', name='Tiệm cà phê Ô Cửa Mùa Đông (88 Đồng Tâm)', cat='cafe', zone='tt', open='7:00 – 22:00', p=[45, 75], new=None, trust=3, w='night', nightView=True,
    gmaps='Tiệm Cà Phê Ô Cửa Mùa Đông, 88 Đồng Tâm, Phường 4, Đà Lạt, Lâm Đồng',
    note='Không gian gỗ vintage có hiên ngắm đồi về đêm, phù hợp ngồi nhóm nhỏ trò chuyện sau bữa tối.', src='')
add(id='cf-maylangthang', name='Mây Lang Thang (7B Hẻm Hoàng Hoa Thám)', cat='cafe', zone='tt', open='7:30 – 22:00', p=[60, 120], new=None, trust=3, w='night', nightView=True,
    gmaps='Mây Lang Thang, 7B Hẻm Hoàng Hoa Thám, Phường 10, Đà Lạt, Lâm Đồng',
    note='Quán cà phê sân khấu ngoài trời & view thung lũng Hoàng Hoa Thám nổi tiếng, buổi tối có đèn và nhạc nhẹ (không phải đêm diễn thì giá đồ uống thường).', src='')
add(id='cf-cobong', name='Tiệm cà phê Cô Bông (238 Yersin)', cat='cafe', zone='tt', open='7:00 – 21:30', p=[40, 65], new=None, trust=3, rain=True, w='night', nightView=True,
    gmaps='Tiệm Cà Phê Cô Bông, 238 Yersin, Phường 9, Đà Lạt, Lâm Đồng',
    note='Quán nhỏ phong cách Đà Lạt xưa ngay gần trung tâm, buổi tối ấm cúng và tránh mưa tốt.', src='')
add(id='cf-horizonview', name='Horizon Coffee (31/6 Ba Tháng Tư)', cat='cafe', zone='tt', open='7:00 – 21:30', p=[55, 90], new=None, trust=2, w='night', nightView=True,
    gmaps='Horizon Coffee, 31/6 Đường 3 Tháng 4, Phường 3, Đà Lạt, Lâm Đồng',
    note='Sân thượng trên cao đầu đèo Prenn, cụm cùng Thông Ơi & Góc của Tùng, nhìn trọn rừng thông và đèn phố về đêm.', src='')
add(id='cf-thunglungden', name='Tiệm cà phê Thung Lũng Đèn (Dốc số 7 Trại Mát)', cat='cafe', zone='caudat', open='7:00 – 22:00', p=[50, 80], new=None, trust=2, w='night', nightView=True,
    gmaps='Tiệm Cà Phê Thung Lũng Đèn, Dốc số 7 Trại Mát, Phường 11, Đà Lạt, Lâm Đồng',
    note='Đúng tên gọi: nhìn thẳng xuống thung lũng nhà kính Trại Mát rực sáng ban đêm.', src='')
add(id='cf-woodstock', name='Woodstock Coffee (80 Bùi Thị Xuân)', cat='cafe', zone='tt', open='7:00 – 22:30', p=[45, 75], new=None, trust=3, rain=True, w='night', nightView=True,
    gmaps='Woodstock Coffee, 80 Bùi Thị Xuân, Phường 2, Đà Lạt, Lâm Đồng',
    note='Quán gỗ ấm phong cách acoustic ngay Bùi Thị Xuân, mở khuya tới 22:30, tiện ghé sau khi ăn Lẩu bò Hạnh.', src='')

# ---- Bổ sung v49: Quán ăn / lẩu / nướng / ăn khuya bản địa ----
add(id='nh-laubohanh', name='Lẩu bò Hạnh (167 Bùi Thị Xuân)', cat='nhau', zone='tt', open='10:00 – 22:00', p=[120, 170], new=None, trust=3, rain=True, w='dinner',
    gmaps='Lẩu Bò Hạnh, 167 Bùi Thị Xuân, Phường 2, Đà Lạt, Lâm Đồng',
    note='Quán lẩu bò lâu năm đường Bùi Thị Xuân, nước dùng đậm vị, thịt mềm, bàn rộng dễ ngồi nhóm 6 người.', src='')
add(id='nh-fungichingu', name='Quán nướng Fungi Chingu (Chợ Đêm)', cat='nhau', zone='tt', open='11:00 – 22:00', p=[150, 220], new=None, trust=3, rain=True, w='dinner',
    gmaps='Fungi Chingu, 1 Nguyễn Thị Minh Khai, Phường 1, Đà Lạt, Lâm Đồng',
    note='Đồ nướng Hàn Quốc nổi tiếng ngay cạnh Chợ Đêm, không gian ấm, rất tiện ăn xong dạo bộ hoặc đi cà phê tối.', src='')
add(id='nh-laumuc', name='Lẩu Mực Khổng Lồ Đà Lạt (15 Hoàng Diệu)', cat='nhau', zone='tt', open='11:00 – 22:30', p=[140, 200], new=None, trust=2, rain=True, w='dinner',
    gmaps='Lẩu Mực Khổng Lồ, 15 Hoàng Diệu, Phường 5, Đà Lạt, Lâm Đồng',
    note='Nồi lẩu mực tươi chua cay nóng hổi hợp trời lạnh buổi tối Đà Lạt, khu Hoàng Diệu dễ gửi xe.', src='')
add(id='nh-tiemnuongxomleo', name='Tiệm Nướng Xóm Lèo (Huỳnh Tấn Phát, P.11)', cat='nhau', zone='caudat', open='15:00 – 22:00', p=[150, 220], new=None, trust=2, w='dinner', nightView=True,
    gmaps='Tiệm Nướng Xóm Lèo, Đường Huỳnh Tấn Phát, Phường 11, Đà Lạt, Lâm Đồng',
    note='Vừa nướng thịt nóng hổi vừa ngắm hoàng hôn và đèn nhà kính Xóm Lèo, đi xong sang ngay Lời Của Gió kế bên.', src='')
add(id='nh-quanxua', name='Nướng Ngói Quán Xưa (427/3 Phan Đình Phùng)', cat='nhau', zone='tt', open='11:30 – 22:30', p=[140, 210], new=None, trust=3, rain=True, w='dinner',
    gmaps='Quán Xưa Đà Lạt, 427/3 Phan Đình Phùng, Phường 2, Đà Lạt, Lâm Đồng',
    note='Quán nướng ngói & lẩu lâu năm được dân địa phương khen thịt ướp vừa miệng, phục vụ nhanh cho nhóm đông.', src='')
add(id='an-banhuotthao', name='Bánh ướt lòng gà Thảo (Triệu Việt Vương)', cat='an', zone='tt', open='7:00 – 17:00', p=[40, 60], new=None, trust=3, rain=True, w='breakfast',
    gmaps='Bánh Ướt Lòng Gà Thảo, 12A Triệu Việt Vương, Phường 4, Đà Lạt, Lâm Đồng',
    note='Tuyến đi Dinh III & Hồ Tuyền Lâm, gà xé ngon, nước mắm chua ngọt vừa vị, ít đông hơn trung tâm.', src='')
add(id='an-bunrieucolan', name='Bún riêu Cô Lan (29 Nguyễn Văn Trỗi)', cat='an', zone='tt', open='6:30 – 14:00', p=[35, 50], new=None, trust=3, rain=True, w='breakfast',
    gmaps='Bún Riêu Cô Lan, 29 Nguyễn Văn Trỗi, Phường 2, Đà Lạt, Lâm Đồng',
    note='Bún riêu nóng hổi kèm giò & chả cây, quán ruột sáng sớm của dân bản địa ngay trung tâm.', src='')
add(id='an-phohieu', name='Phở Hiếu (103 Nguyễn Văn Trỗi)', cat='an', zone='tt', open='6:00 – 21:00', p=[45, 65], new=None, trust=3, rain=True, w='breakfast',
    gmaps='Phở Hiếu, 103 Nguyễn Văn Trỗi, Phường 2, Đà Lạt, Lâm Đồng',
    note='Quán phở lâu đời cạnh Kem Phụng, nước dùng xương đậm đà, ăn sáng hay ăn trưa trời lạnh đều hợp.', src='')
add(id='an-kemphung', name='Kem bơ Phụng (97A Nguyễn Văn Trỗi)', cat='an', zone='tt', open='8:00 – 22:00', p=[30, 50], new=None, trust=3, rain=True, w='night',
    gmaps='Kem Phụng, 97A Nguyễn Văn Trỗi, Phường 2, Đà Lạt, Lâm Đồng',
    note='Đối trọng lâu năm với Thanh Thảo, bơ sáp đánh mịn béo ngậy, mở tới 22:00 tiện ăn tráng miệng buổi tối.', src='')
add(id='an-banhcancaybo', name='Bánh căn Cây Bơ (56 Tăng Bạt Hổ)', cat='an', zone='tt', open='6:00 – 11:30', p=[35, 55], new=None, trust=3, rain=True, w='breakfast',
    gmaps='Bánh Căn Cây Bơ, 56 Tăng Bạt Hổ, Phường 1, Đà Lạt, Lâm Đồng',
    note='Quán bánh căn bình dân ngay khu chợ, nhân trứng vịt/cút tươi nóng, mắm hành kèm xíu mại vừa ăn.', src='')
add(id='an-dungbeo', name='Sữa đậu nành Dung Béo (2/2 Nguyễn Văn Cừ)', cat='an', zone='tt', open='17:00 – 23:00', p=[15, 35], new=None, trust=3, w='night',
    gmaps='Sữa Đậu Nành Dung Béo, 2/2 Nguyễn Văn Cừ, Phường 1, Đà Lạt, Lâm Đồng',
    note='Quán sữa đậu nành & bánh ngọt đêm đông khách địa phương gần chợ, ấm bụng trước khi về phòng.', src='')

# ---- Bổ sung v68: 15 quán ăn / nhậu / cafe ngon gần trung tâm tổng hợp từ TikTok, Threads, Riviu & Foody ----
add(id='an-banhuotchong', name='Bánh ướt chồng (Hẻm 50 Ngô Quyền)', cat='an', zone='tt', open='7:00 – 19:00', p=[40, 70], new=None, trust=3, rain=True, w='lunch',
    gmaps='Bánh Ướt Chồng, Hẻm 50 Ngô Quyền, Phường 6, Đà Lạt, Lâm Đồng',
    note='Hot TikTok & Threads: bánh ướt tráng nóng xếp chồng dĩa, tự cuốn thịt nướng, nem chua, xoài xanh chấm mắm nêm & mắm ngọt.', src='')
add(id='an-banhbeobahuong', name='Bánh bèo Số 4 Bà Hường (402 Phan Đình Phùng)', cat='an', zone='tt', open='10:00 – 20:00', p=[30, 45], new=None, trust=3, rain=True, w='day',
    gmaps='Bánh Bèo Số 4 Bà Hường, 402 Phan Đình Phùng, Phường 2, Đà Lạt, Lâm Đồng',
    note='Quán bản địa lâu đời được khen dày trên Threads & Foody: bánh bèo chén nóng phủ chấy tôm, da heo giòn rụm, nước mắm ấm.', src='')
add(id='an-comnieunhungoc', name='Cơm niêu Như Ngọc (1/18 Hồ Tùng Mậu)', cat='an', zone='tt', open='10:00 – 21:00', p=[80, 140], new=None, trust=3, rain=True, w='lunch',
    gmaps='Cơm Niêu Như Ngọc, 1/18 Hồ Tùng Mậu, Phường 3, Đà Lạt, Lâm Đồng',
    note='Điểm ăn cơm gia đình top Foody & TikTok ngay trung tâm: cơm niêu cháy giòn, cá bống kho tộ, canh atiso hầm giò heo hợp nhóm đông.', src='')
add(id='an-banhmichaoicolor', name='Bánh mì chảo Icolor (23/2 Đặng Thái Thân)', cat='an', zone='tt', open='7:00 – 14:00', p=[45, 75], new=None, trust=3, w='breakfast',
    gmaps='Bánh Mì Chảo Icolor, 23/2 Đặng Thái Thân, Phường 3, Đà Lạt, Lâm Đồng',
    note='Viral TikTok ăn sáng view rừng thông thoáng đãng: chảo gang nóng hổi trứng ốp la, xíu mại, pate béo & phô mai kéo sợi.', src='')
add(id='an-bunbothientrang', name='Bún bò Thiên Trang (2 Hồ Tùng Mậu)', cat='an', zone='tt', open='6:30 – 15:00', p=[50, 70], new=None, trust=3, rain=True, w='breakfast',
    gmaps='Bún Bò Huế Thiên Trang, 2 Hồ Tùng Mậu, Phường 3, Đà Lạt, Lâm Đồng',
    note='Quán bún bò nổi tiếng trên Foody & Threads ngay trung tâm: nước dùng thơm mắm ruốc sả, gân mềm, giò heo đầy đặn.', src='')
add(id='an-nemhungvan', name='Nem nướng Hùng Vân (150 Bùi Thị Xuân)', cat='an', zone='tt', open='10:00 – 21:00', p=[45, 65], new=None, trust=3, rain=True, w='lunch',
    gmaps='Nem Nướng Hùng Vân, 150 Bùi Thị Xuân, Phường 2, Đà Lạt, Lâm Đồng',
    note='Được review cao trên TikTok & Riviu cạnh trung tâm: nem nướng than thơm, rau Đà Lạt tươi, tương chấm đậu phộng béo sánh.', src='')
add(id='an-yaourt48', name='Yaourt phô mai Cô Cúc (48 Khe Sanh)', cat='an', zone='tt', open='7:00 – 21:00', p=[15, 35], new=None, trust=3, rain=True, w='day',
    gmaps='Yaourt Phô Mai 48 Khe Sanh, Phường 10, Đà Lạt, Lâm Đồng',
    note='Huyền thoại ăn vặt phủ sóng TikTok & Riviu: sữa chua phô mai béo mịn nhà làm ăn cùng trứng lòng đào muối tiêu chanh.', src='')
add(id='an-kembonari', name='Kem bơ Nari (74C Nguyễn Văn Trỗi)', cat='an', zone='tt', open='9:00 – 22:00', p=[30, 55], new=None, trust=3, rain=True, w='night',
    gmaps='Kem Bơ Nari, 74C Nguyễn Văn Trỗi, Phường 2, Đà Lạt, Lâm Đồng',
    note='Tiệm kem bơ viral TikTok & Threads sát Chợ Đà Lạt: bơ sáp xay mịn ít ngọt, kết hợp kem dừa & kem sầu riêng mát béo.', src='')
add(id='an-banhtrang46', name='Bánh tráng nướng Cô Phượng (46 Nguyễn Văn Trỗi)', cat='an', zone='tt', open='15:00 – 22:30', p=[20, 40], new=None, trust=3, w='night',
    gmaps='Bánh Tráng Nướng 46 Nguyễn Văn Trỗi, Phường 2, Đà Lạt, Lâm Đồng',
    note='Tọa độ pizza Đà Lạt hot TikTok ngay phố đi bộ: vỏ mỏng giòn rụm, nhiều phô mai, trứng cút, khô bò, pate & sốt me.', src='')
add(id='nh-tuytuulau', name='Túy Tửu Lầu (19 Ngô Thì Sỹ)', cat='nhau', zone='tt', open='10:00 – 23:00', p=[150, 230], new=None, trust=3, rain=True, w='dinner',
    gmaps='Túy Tửu Lầu, 19 Ngô Thì Sỹ, Phường 4, Đà Lạt, Lâm Đồng',
    note='Quán lẩu nướng kiếm hiệp viral TikTok & Threads: bò nướng đá Hàn Băng Chưởng, uống rượu bằng bát, cực vui cho nhóm đông.', src='')
add(id='nh-gatuktuk', name='Tiệm gà TukTuk (Trần Khánh Dư – P.8)', cat='nhau', zone='tt', open='10:00 – 22:00', p=[120, 190], new=None, trust=3, rain=True, w='dinner',
    gmaps='Tiệm Gà TukTuk, Phường 8, Đà Lạt, Lâm Đồng',
    note='Rất nổi trên TikTok & Riviu: gà nướng sốt tiêu xanh đậm đà, gà nướng mắm nhĩ ăn kèm cơm lam & khoai tây lắc nóng.', src='')
add(id='nh-cutkitbbq', name='Cút Kít BBQ & Beer (145 Phan Bội Châu)', cat='nhau', zone='tt', open='16:30 – 22:30', p=[160, 240], new=None, trust=3, rain=True, w='dinner',
    gmaps='Cút Kít BBQ & Beer, 145 Phan Bội Châu, Phường 1, Đà Lạt, Lâm Đồng',
    note='Review cao trên Riviu & TikTok ngay trung tâm: nướng than hoa thịt cắt dày ướp sốt đậm, kèm lẩu thái & bia mát hợp tụ tập.', src='')
add(id='nh-nuongchu', name='Quán Nướng Chu (3 Phạm Ngũ Lão)', cat='nhau', zone='tt', open='17:00 – 23:00', p=[140, 210], new=None, trust=3, rain=True, w='dinner',
    gmaps='Quán Nướng Chu, 3 Phạm Ngũ Lão, Phường 3, Đà Lạt, Lâm Đồng',
    note='Quán nướng ngói & nhậu đêm nổi tiếng trên TikTok lẫn dân địa phương sát Home: bò tơ nướng, ba chỉ ngũ vị, vú heo nướng chao.', src='')
add(id='cf-cacaooi', name='Ca Cao Ơi (4 Phan Bội Châu)', cat='cafe', zone='tt', open='7:30 – 22:00', p=[40, 70], new=None, trust=3, rain=True, w='night', nightView=True,
    gmaps='Ca Cao Ơi, 4 Phan Bội Châu, Phường 1, Đà Lạt, Lâm Đồng',
    note='Tiệm cacao tông cam hot TikTok & Threads cách chợ 3 phút đi bộ: cacao nóng nguyên chất, cacao trứng & bánh chocolate ấm bụng.', src='')
add(id='cf-bluedream', name='Blue Dream Bread (14 Vạn Hạnh)', cat='cafe', zone='tt', open='7:30 – 21:00', p=[45, 85], new=None, trust=3, rain=True, w='day',
    gmaps='Blue Dream Bread, 14 Vạn Hạnh, Phường 8, Đà Lạt, Lâm Đồng',
    note='Tiệm bánh Âu thủ công & cafe sân vườn viral TikTok/Instagram: croissant bơ nướng mới mỗi sáng, bánh ngọt & trà nóng rất chill.', src='')
add(id='nh-nabito', name='Karaoke NABITO (Nguyễn Trãi – Yersin)', cat='nhau', zone='tt', open='10:00 – 00:00', p=[120, 220], new=None, trust=3, rain=True, w='night', nightView=True,
    gmaps='Karaoke NABITO, Nguyễn Trãi, Phường 10, Đà Lạt, Lâm Đồng',
    link='https://www.google.com/maps/place/Karaoke+NABITO/@11.9410844,108.4521209,17z/data=!4m6!3m5!1s0x31711318970fd261:0x67289d33c081326c!8m2!3d11.9410844!4d108.4521209!16s%2Fg%2F11gzx4hb1',
    note='Quán karaoke giải trí buổi tối ngay khu trung tâm Nguyễn Trãi – Yersin (~1.9 km từ Home), hợp tăng 2 hát hò nhóm sau bữa tối. Nên gọi hỏi phòng & xác nhận giờ mở trước khi ghé.', src='')

# ---- Bổ sung v49: Check-in & Săn mây nổi bật ----
add(id='ci-truclamview', name='Thiền viện Trúc Lâm (Hồ Tuyền Lâm)', cat='checkin', zone='tuyenlam', open='5:00 – 21:00', p=[0, 0], new=None, trust=3,
    gmaps='Thiền Viện Trúc Lâm Đà Lạt, Trúc Lâm Yên Tử, Phường 3, Đà Lạt, Lâm Đồng',
    note='Ngôi thiền viện lớn giữa rừng thông nhìn thẳng xuống Hồ Tuyền Lâm, miễn phí vào cổng, rất tiện ghép tuyến Nam.', src='')
add(id='ci-chuatau', name='Chùa Tàu – Thiên Vương Cổ Sát (385 Khe Sanh)', cat='checkin', zone='tt', open='7:00 – 17:00', p=[0, 0], new=None, trust=3,
    gmaps='Chùa Thiên Vương Cổ Sát, 385 Khe Sanh, Phường 10, Đà Lạt, Lâm Đồng',
    note='Chùa cổ kiến trúc Hoa giữa đồi thông đường Khe Sanh, có chiếc bàn xoay kỳ lạ và tầm nhìn thoáng rộng.', src='')
add(id='ci-vuonhoa', name='Vườn hoa Thành phố Đà Lạt (2 Trần Nhân Tông)', cat='checkin', zone='tt', open='7:00 – 18:00', p=[100, 100], new=None, trust=3,
    gmaps='Vườn Hoa Thành Phố Đà Lạt, 2 Trần Nhân Tông, Phường 8, Đà Lạt, Lâm Đồng',
    note='Nằm cuối Hồ Xuân Hương, tháng 1 hoa nở rất rực rỡ, đường đi phẳng rộng hợp đi dạo sáng.', src='')
add(id='ci-duongham', name='Đường hầm Đất Sét (Hồ Tuyền Lâm)', cat='checkin', zone='tuyenlam', open='7:00 – 17:00', p=[120, 120], new=None, trust=3,
    gmaps='Đường Hầm Điêu Khắc Đà Lạt, Hồ Tuyền Lâm, Phường 4, Đà Lạt, Lâm Đồng',
    note='Khu điêu khắc đất đỏ bazan kèm hồ vô cực sát Hồ Tuyền Lâm, đi sâu theo trục Nam sau Datanla.', src='')
add(id='ci-thunglungty', name='Thung lũng Tình Yêu (7 Mai Anh Đào)', cat='checkin', zone='bac', open='7:30 – 17:00', p=[250, 350], new=None, trust=3,
    gmaps='Thung Lũng Tình Yêu, 7 Mai Anh Đào, Phường 8, Đà Lạt, Lâm Đồng',
    note='Khu sinh thái rừng thông & hồ Đa Thiện rộng lớn phía Bắc, phù hợp nhóm muốn đi dạo ngắm cảnh nửa buổi.', src='')
add(id='may-diengio', name='Cánh đồng Điện gió Cầu Đất (Xuân Trường)', cat='may', zone='caudat', open='4:30 – 18:00', p=[0, 0], new=None, trust=3, w='dawn',
    gmaps='Đồi Chè Cầu Đất Farm, Xuân Trường, Đà Lạt, Lâm Đồng',
    note='Cụm tuabin gió khổng lồ ngay cạnh đồi chè Cầu Đất, đón bình minh và săn mây đẹp nhất 5:00 – 6:30.', src='')

# ---- Bổ sung v49: Homestay đẹp cho nhóm ----
add(id='o-lengkeng', name='LengKeng Dalat Homestay (57/4 Hoàng Hoa Thám)', cat='o', zone='tt', open='Nhận phòng 14:00', p=[220, 320], new=None, trust=3,
    gmaps='LengKeng Dalat Homestay, 57/4 Hoàng Hoa Thám, Phường 10, Đà Lạt, Lâm Đồng',
    note='Nằm trên triền đồi Hoàng Hoa Thám nhìn ra thung lũng, có phòng rộng cho nhóm và sân gỗ ngắm bình minh.', src='')
add(id='o-seenhouse', name='The Seen House (Hồ Tuyền Lâm)', cat='o', zone='tuyenlam', open='Nhận phòng 14:00', p=[260, 380], new=None, trust=3,
    gmaps='The Seen House, Vườn Thương, Hồ Tuyền Lâm, Đà Lạt, Lâm Đồng',
    note='Homestay kính nhìn thẳng mặt Hồ Tuyền Lâm yên tĩnh giữa rừng thông, hợp nhóm thích không gian chữa lành.', src='')

# Tinh chỉnh thông tin một số điểm cũ giữ lại cho chuẩn xác hơn
PATCH = {
    'an-banhcan': {'name': 'Bánh căn Nhà Chung', 'open': '6:30 – 11:00', 'trust': 3,
                   'note': 'Đường Nhà Chung gần trung tâm. Năm 2024 nhóm 6 người ăn hết 390k, nóng giòn dễ ăn sáng sớm.'},
    'an-banhcanh': {'name': 'Bánh canh Xuân An (15A Nhà Chung)', 'open': '7:00 – 21:00', 'trust': 3,
                    'note': 'Quán lâu năm dân bản địa cực chuộng: sáng bán bún bò/mì Quảng, từ trưa (11:30) bán bánh canh chả cá, giò heo.'},
    'an-banhtrang': {'name': 'Bánh tráng nướng Dì Đinh (26 Hoàng Diệu)', 'open': '13:30 – 20:30', 'trust': 3,
                     'note': 'Quán bánh tráng nướng uy tín nhất đường Hoàng Diệu, không gian rộng, topping đầy đặn, giá minh bạch.'},
    'an-taongo': {'name': 'Lẩu gà lá é Tao Ngộ (11 Kim Đồng / 3/4)', 'open': '9:00 – 22:00', 'trust': 3},
    'an-banhuot': {'name': 'Bánh ướt lòng gà Trang (15F Tăng Bạt Hổ)', 'open': '7:00 – 19:00', 'trust': 3},
    'an-xiumai': {'name': 'Bánh mì xíu mại Hồng (72 Yersin)', 'open': '6:00 – 10:30', 'trust': 3},
    'an-nembahung': {'name': 'Nem nướng Bà Hùng (328 Phan Đình Phùng)', 'open': '10:30 – 21:00', 'trust': 3},
    'nh-laude': {'name': 'Lẩu dê Tay Cầm Ngân (21/19A Trần Phú)', 'open': '11:00 – 22:00', 'trust': 3},
    'may-thienphucduc': {'lat': 11.9870, 'lng': 108.4265, 'approx': False, 'gmaps': 'Đồi Thiên Phúc Đức, Phường 7, Đà Lạt, Lâm Đồng'},
    'cf-gocctung': {'open': '14:00 – 21:30', 'nightView': True, 'gmaps': 'Tiệm Cà Phê Góc của Tùng, Hẻm 32 Đường 3 Tháng 4, Phường 3, Đà Lạt, Lâm Đồng'},
    'cf-lululola': {'nightView': True, 'gmaps': 'Lululola Coffee+, Đèo Prenn, Phường 3, Đà Lạt, Lâm Đồng'},
    'cf-tuimoto': {'nightView': True, 'gmaps': 'Tiệm Cà Phê Túi Mơ To, Hẻm 31 Sào Nam, Phường 11, Đà Lạt, Lâm Đồng'},
    'may-binhminhoi': {'name': 'Tiệm cà phê Bình Minh Ơi (89 Hoàng Hoa Thám)', 'zone': 'tt', 'open': '4:30 – 22:00', 'nightView': True,
                       'gmaps': 'Tiệm Cà Phê Bình Minh Ơi, 89 Hoàng Hoa Thám, Phường 10, Đà Lạt, Lâm Đồng'},
    'may-diffhouse': {'name': "The Diff House's (Đất Làng, Cầu Đất)", 'open': '5:00 – 18:00',
                      'gmaps': "The Diff House's, 066/3 Đất Làng, Xuân Trường, Đà Lạt, Lâm Đồng"},
    'may-giocaudat': {'name': 'Gió Cầu Đất Coffee (QL20, Cầu Đất)', 'open': '4:30 – 19:00',
                      'gmaps': 'Gió Cầu Đất Coffee, Quốc lộ 20, Xuân Trường, Đà Lạt, Lâm Đồng'},
    'cf-chiecla': {'name': 'Tiệm cà phê Hoàng Hôn Chiều (Dốc số 9 Trại Mát)', 'zone': 'caudat', 'open': '5:00 – 19:00',
                   'gmaps': 'Tiệm Cà Phê Hoàng Hôn Chiều, Dốc số 9, Trại Mát, Phường 11, Đà Lạt, Lâm Đồng'},
    'cf-wildernest': {'name': 'The Wilder-nest (Thôn 3 Tà Nung)', 'open': '7:00 – 18:00',
                      'gmaps': 'The Wilder-nest, Tà Nung, Đà Lạt, Lâm Đồng'},
    'cf-gach': {'name': 'Gạch since 1988 (Thôn 3 Tà Nung)', 'open': '7:30 – 18:00',
                'gmaps': 'Gạch since 1988, Tà Nung, Đà Lạt, Lâm Đồng'},
    'an-ganuong': {'name': 'Gà nướng cơm lam Đèo Tà Nung (ĐT725)', 'open': '9:00 – 19:00',
                   'gmaps': 'Gà Nướng Cơm Lam Tà Nung, ĐT725, Tà Nung, Đà Lạt, Lâm Đồng'},
    'nh-369': {'name': 'Quán 369 (369 Hai Bà Trưng)', 'open': '16:00 – 23:30',
               'gmaps': '369 Hai Bà Trưng, Phường 6, Đà Lạt, Lâm Đồng'},
    'an-lau668': {'gmaps': 'Lẩu gà lá é 668, 2B Chu Văn An, Phường 3, Đà Lạt, Lâm Đồng'},
    'an-taongo': {'gmaps': 'Lẩu gà lá é Tao Ngộ, 11 Kim Đồng, Phường 6, Đà Lạt, Lâm Đồng'},
    'may-xuongrong': {'gmaps': 'Tiệm Cà Phê Hoa Xương Rồng, 89 Hoàng Hoa Thám, Đà Lạt, Lâm Đồng'},
    'cf-changvang': {'nightView': True, 'gmaps': 'Chạng Vạng Coffee, Phường 10, Đà Lạt, Lâm Đồng'},
    'cf-kimochi': {'nightView': True, 'gmaps': 'Kimochi Coffee, 2/4 Trần Quang Diệu, Phường 10, Đà Lạt, Lâm Đồng'},
    'cf-meli': {'gmaps': 'Mêli Thư Quán, Trần Hưng Đạo, Đà Lạt, Lâm Đồng'},
    'nh-oc1c': {'gmaps': 'Quán ốc 1C, Phù Đổng Thiên Vương, Đà Lạt, Lâm Đồng'},
    'nh-chodem': {'nightView': True, 'gmaps': 'Chợ Đêm Đà Lạt, Nguyễn Thị Minh Khai, Đà Lạt, Lâm Đồng'},
    'ci-xomleo': {'nightView': True, 'gmaps': 'Dốc Xóm Lèo, Trại Mát, Phường 11, Đà Lạt, Lâm Đồng'},
    'ci-cogiang': {'gmaps': 'Đường Cô Giang, Phường 9, Đà Lạt, Lâm Đồng'},
    'o-bell': {'gmaps': 'Bell Dalat Hostel, Đà Lạt, Lâm Đồng'},
    'o-bika': {'gmaps': 'BIKA Hostel and Dorm, Đà Lạt, Lâm Đồng'},
}

import re as _re

IMG_POOL = {
    'cloud1':    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=480&q=75',
    'cloud2':    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=480&q=75',
    'cloud3':    'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=480&q=75',
    'tea1':      'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=480&q=75',
    'pine1':     'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=480&q=75',
    'pine2':     'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=480&q=75',
    'lake1':     'https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&w=480&q=75',
    'lake2':     'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=480&q=75',
    'fall1':     'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=480&q=75',
    'flower1':   'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=480&q=75',
    'temple1':   'https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=480&q=75',
    'church1':   'https://images.unsplash.com/photo-1548625149-fc4a29cf7092?auto=format&fit=crop&w=480&q=75',
    'train1':    'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=480&q=75',
    'villa1':    'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=480&q=75',
    'cf_day1':   'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=480&q=75',
    'cf_day2':   'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=480&q=75',
    'cf_wood':   'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=480&q=75',
    'cf_garden': 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=480&q=75',
    'cf_spec':   'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=480&q=75',
    'cf_sunset': 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=480&q=75',
    'cf_night1': 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=480&q=75',
    'cf_night2': 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=480&q=75',
    'cf_night3': 'https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=480&q=75',
    'cf_night4': 'https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=480&q=75',
    'hotpot1':   'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=480&q=75',
    'hotpot2':   'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=480&q=75',
    'bbq1':      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=480&q=75',
    'bbq2':      'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=480&q=75',
    'pho1':      'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=480&q=75',
    'banhmi1':   'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=480&q=75',
    'snack1':    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=480&q=75',
    'snack2':    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=480&q=75',
    'seafood':   'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=480&q=75',
    'dessert':   'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=480&q=75',
    'market1':   'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=480&q=75',
    'home1':     'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=480&q=75',
    'home2':     'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=480&q=75',
    'home3':     'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=480&q=75',
    'home4':     'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=480&q=75',
}

IMG_EXACT = {
    'may-caudat': 'tea1', 'may-diengio': 'tea1', 'may-giocaudat': 'tea1', 'may-caugo': 'cloud1',
    'may-honbo': 'cloud2', 'may-daphu': 'cloud3', 'may-dankia': 'lake2', 'may-thienphucduc': 'pine2',
    'may-binhminhoi': 'cf_sunset', 'may-xuongrong': 'cf_sunset', 'may-diffhouse': 'cloud2',
    'ci-hxh': 'lake1', 'ci-tuyenlam': 'lake2', 'ci-lamvien': 'flower1', 'ci-vuonhoa': 'flower1',
    'ci-gadalat': 'train1', 'ci-datanla': 'fall1', 'ci-linhphuoc': 'temple1',
    'ci-truclamview': 'temple1', 'ci-chuatau': 'temple1', 'ci-nhathoconga': 'church1',
    'ci-dinh3': 'villa1', 'ci-duongham': 'pine1', 'ci-thunglungty': 'lake1',
    'ci-robin': 'pine2', 'ci-cogiang': 'villa1', 'ci-xomleo': 'cf_sunset',
    'nh-chodem': 'market1', 'nh-oc1c': 'seafood', 'nh-oc33': 'seafood', 'nh-laumuc': 'seafood',
    'nh-tiemnuongxomleo': 'bbq1', 'nh-fungichingu': 'bbq2', 'nh-cuduc': 'bbq1', 'nh-quanxua': 'bbq2',
    'cf-gocctung': 'cf_night1', 'cf-lululola': 'cf_night2', 'cf-loicuagio': 'cf_night3',
    'cf-kong': 'cf_night4', 'cf-thongoi': 'cf_night1', 'cf-ocuamuadong': 'cf_night2',
    'cf-maylangthang': 'cf_night3', 'cf-cobong': 'cf_night4', 'cf-horizonview': 'cf_night1',
    'cf-thunglungden': 'cf_night2', 'cf-woodstock': 'cf_night3', 'cf-changvang': 'cf_sunset',
    'cf-cheoveooo': 'cf_sunset', 'cf-chiecla': 'cf_sunset', 'cf-tuimoto': 'cf_garden',
    'cf-laviet': 'cf_spec', 'cf-tung': 'cf_spec', 'cf-still': 'cf_wood', 'cf-ancafe': 'cf_garden',
    'cf-melinh': 'cf_day1', 'cf-intheforest': 'pine1', 'cf-doimotnguoi': 'lake1',
    'an-banhuotchong': 'snack1', 'an-banhbeobahuong': 'snack2', 'an-comnieunhungoc': 'hotpot2',
    'an-banhmichaoicolor': 'banhmi1', 'an-bunbothientrang': 'pho1', 'an-nemhungvan': 'snack1',
    'an-yaourt48': 'dessert', 'an-kembonari': 'dessert', 'an-banhtrang46': 'snack2',
    'nh-tuytuulau': 'bbq2', 'nh-gatuktuk': 'bbq1', 'nh-cutkitbbq': 'bbq2', 'nh-nuongchu': 'bbq1',
    'cf-cacaooi': 'cf_wood', 'cf-bluedream': 'cf_garden', 'nh-nabito': 'cf_night4',
}

def _hidx(pid, n):
    return int(hashlib.md5(pid.encode()).hexdigest(), 16) % n

def _pick_img(p):
    pid = p['id']
    if pid in IMG_EXACT:
        return IMG_POOL[IMG_EXACT[pid]]
    nm = p.get('name', '').lower()
    cat = p.get('cat', '')
    if cat == 'o':
        return IMG_POOL[['home1', 'home2', 'home3', 'home4'][_hidx(pid, 4)]]
    if cat == 'may':
        return IMG_POOL[['cloud1', 'cloud2', 'cloud3'][_hidx(pid, 3)]]
    if cat == 'cafe':
        if p.get('nightView'):
            return IMG_POOL[['cf_night1', 'cf_night2', 'cf_night3', 'cf_night4'][_hidx(pid, 4)]]
        return IMG_POOL[['cf_day1', 'cf_day2', 'cf_wood', 'cf_garden', 'cf_spec'][_hidx(pid, 5)]]
    if 'lẩu' in nm:
        return IMG_POOL[['hotpot1', 'hotpot2'][_hidx(pid, 2)]]
    if 'nướng' in nm or 'gà nướng' in nm:
        return IMG_POOL[['bbq1', 'bbq2'][_hidx(pid, 2)]]
    if 'ốc' in nm or 'mực' in nm:
        return IMG_POOL['seafood']
    if 'phở' in nm or 'bún' in nm or 'bánh canh' in nm:
        return IMG_POOL['pho1']
    if 'bánh mì' in nm or 'xíu mại' in nm:
        return IMG_POOL['banhmi1']
    if 'kem' in nm or 'chè' in nm or 'sữa đậu' in nm:
        return IMG_POOL['dessert']
    if 'bánh căn' in nm or 'bánh ướt' in nm or 'nem' in nm or 'bánh tráng' in nm:
        return IMG_POOL[['snack1', 'snack2'][_hidx(pid, 2)]]
    if cat == 'nhau':
        return IMG_POOL[['hotpot1', 'bbq1', 'hotpot2', 'bbq2'][_hidx(pid, 4)]]
    if cat == 'an':
        return IMG_POOL[['snack1', 'pho1', 'snack2'][_hidx(pid, 3)]]
    return IMG_POOL[['pine1', 'pine2', 'lake1', 'cloud1'][_hidx(pid, 4)]]

def _make_gmaps_query(p):
    if p.get('gmaps'):
        return p['gmaps']
    nm = _re.sub(r'\s*\((?:ăn vặt|phòng gia đình[^)]*|biệt thự Pháp|tạm[^)]*|cũ|mới)\)\s*', ' ', p.get('name', ''), flags=_re.I)
    nm = _re.sub(r'[()]', ', ', nm)
    nm = _re.sub(r'\s*,\s*,+', ',', nm)
    nm = _re.sub(r'\s+', ' ', nm).strip(' ,')
    if 'đà lạt' in nm.lower() or 'da lat' in nm.lower():
        return f'{nm}, Lâm Đồng'
    return f'{nm}, Đà Lạt, Lâm Đồng'

MENU_EXACT = {
    'nh-laubobatoa': [
        {'n': 'Lẩu bò Quán Gỗ (nhỏ / vừa / lớn)', 'p': '140k – 300k/nồi'},
        {'n': 'Bắp bò hấp gừng', 'p': '80k – 120k'},
        {'n': 'Đuôi bò hầm / Lòng xào dưa', 'p': '70k – 150k'},
        {'n': 'Bò tơ nướng tảng', 'p': '120k – 150k'},
        {'n': 'Mì gói / rau xanh gọi thêm', 'p': '15k – 30k'},
    ],
    'an-taongo': [
        {'n': 'Lẩu gà lá é (nhỏ / vừa / lớn)', 'p': '200k – 400k/nồi'},
        {'n': 'Chân gà hấp hành', 'p': '50k – 80k'},
        {'n': 'Lòng mề gà xào mướp / nấm', 'p': '60k – 100k'},
        {'n': 'Bún tươi / mì / lá é thêm', 'p': '15k – 30k'},
    ],
    'an-lau668': [
        {'n': 'Lẩu gà lá é (2 – 4 người)', 'p': '220k – 380k/nồi'},
        {'n': 'Gà ta luộc / hấp lá chanh', 'p': '160k – 260k'},
        {'n': 'Lòng gà xào mướp', 'p': '65k – 95k'},
        {'n': 'Nấm / măng tươi / lá é thêm', 'p': '20k – 35k'},
    ],
    'nh-oc33': [
        {'n': 'Ốc bươu nhồi thịt (best seller)', 'p': '120k – 160k/thố'},
        {'n': 'Bò / heo nướng sả', 'p': '100k – 150k'},
        {'n': 'Mực nướng muối ớt', 'p': '120k – 180k'},
        {'n': 'Lẩu đuôi bò', 'p': '160k – 220k/nồi'},
    ],
    'nh-cuduc': [
        {'n': 'Bò tơ / ba chỉ / vú heo nướng ngói', 'p': '100k – 220k/đĩa'},
        {'n': 'Hải sản nướng ngói', 'p': '130k – 220k/đĩa'},
        {'n': 'Lẩu dê / lẩu bò', 'p': '160k – 250k/nồi'},
        {'n': 'Rau / bánh mì / chấm chao', 'p': '15k – 30k'},
    ],
    'nh-fungichingu': [
        {'n': 'Ba chỉ bò Mỹ / dẻ sườn / ba chỉ heo', 'p': '90k – 200k/phần'},
        {'n': 'Combo nướng nhóm (2 – 4 người)', 'p': '200k – 500k'},
        {'n': 'Cơm trộn / canh kim chi / mì cay', 'p': '50k – 100k'},
        {'n': 'Tokbokki phô mai / bánh xèo Hàn', 'p': '65k – 120k'},
    ],
    'nh-laubohanh': [
        {'n': 'Lẩu bò thập cẩm (nhỏ / lớn)', 'p': '180k – 320k/nồi'},
        {'n': 'Gân / nạm / bò tái gọi thêm', 'p': '70k – 110k'},
        {'n': 'Mì / rau / đậu hũ thêm', 'p': '15k – 30k'},
    ],
    'nh-laumuc': [
        {'n': 'Lẩu mực khổng lồ chua cay', 'p': '220k – 360k/nồi'},
        {'n': 'Mực nướng sa tế / chiên giòn', 'p': '120k – 180k'},
        {'n': 'Bún / rau / nấm thêm', 'p': '20k – 35k'},
    ],
    'nh-tiemnuongxomleo': [
        {'n': 'Set nướng tổng hợp view đồi', 'p': '220k – 390k/set'},
        {'n': 'Ba chỉ heo / bò cuộn nấm nướng', 'p': '95k – 150k'},
        {'n': 'Lẩu nóng kèm rau Đà Lạt', 'p': '180k – 260k/nồi'},
        {'n': 'Nước ngọt / bia lon', 'p': '20k – 35k'},
    ],
    'nh-quanxua': [
        {'n': 'Bò nướng ngói / bắp bò ướp', 'p': '110k – 180k/đĩa'},
        {'n': 'Heo rừng / ba chỉ nướng sa tế', 'p': '110k – 160k/đĩa'},
        {'n': 'Lẩu bò / lẩu hải sản nóng', 'p': '180k – 260k/nồi'},
        {'n': 'Khoai tây chiên / gỏi trộn', 'p': '50k – 85k'},
    ],
    'nh-laude': [
        {'n': 'Lẩu dê tay cầm (2 – 4 người)', 'p': '200k – 350k/nồi'},
        {'n': 'Dê hấp gừng / nướng sa tế', 'p': '140k – 200k'},
        {'n': 'Sườn dê nướng / xào lăn', 'p': '130k – 190k'},
        {'n': 'Đậu hũ / mì / rau thêm', 'p': '15k – 30k'},
    ],
    'nh-oc1c': [
        {'n': 'Ốc bươu nhồi thịt thố nóng', 'p': '110k – 150k/thố'},
        {'n': 'Ốc hương xào bơ tỏi / trứng muối', 'p': '90k – 140k'},
        {'n': 'Sò điệp / hàu nướng mỡ hành', 'p': '60k – 110k'},
        {'n': 'Lẩu hải sản / cháo nghêu', 'p': '120k – 220k'},
    ],
    'nh-369': [
        {'n': 'Lẩu nóng / đồ nhậu lai rai đêm', 'p': '150k – 250k/nồi'},
        {'n': 'Bò né / gân bò cháy tỏi', 'p': '90k – 140k'},
        {'n': 'Cánh gà chiên mắm / sụn gà', 'p': '75k – 110k'},
        {'n': 'Bia / nước ngọt', 'p': '20k – 30k'},
    ],
    'nh-chodem': [
        {'n': 'Bánh tráng nướng (pizza Đà Lạt)', 'p': '20k – 35k'},
        {'n': 'Sữa đậu nành nóng + bánh ngọt', 'p': '15k – 30k'},
        {'n': 'Xiên nướng / khoai lang nướng', 'p': '15k – 35k'},
        {'n': 'Dâu lắc / bắp xào bơ', 'p': '25k – 40k'},
    ],
    'an-banhcan': [
        {'n': 'Bánh căn trứng cút / trứng gà (5 cặp)', 'p': '30k – 40k'},
        {'n': 'Bánh căn nhân bò / hải sản', 'p': '45k – 65k'},
        {'n': 'Chén xíu mại / chả gọi thêm', 'p': '10k – 20k'},
        {'n': 'Sữa đậu nành nóng', 'p': '10k – 15k'},
    ],
    'an-banhcanle': [
        {'n': 'Bánh căn trứng cút / trứng vịt', 'p': '30k – 40k'},
        {'n': 'Bánh căn nhân bò / xíu mại', 'p': '40k – 55k'},
        {'n': 'Chả cây / sữa đậu nành', 'p': '10k – 15k'},
    ],
    'an-banhcanthuy': [
        {'n': 'Bánh căn trứng cút lòng đào', 'p': '30k – 40k'},
        {'n': 'Bánh căn nhân bò băm', 'p': '40k – 55k'},
        {'n': 'Xíu mại chén thêm', 'p': '10k – 15k'},
    ],
    'an-banhcancaybo': [
        {'n': 'Bánh căn trứng vịt / trứng cút', 'p': '30k – 45k'},
        {'n': 'Chén mắm hành xíu mại', 'p': '10k – 15k'},
        {'n': 'Sữa đậu nành nóng', 'p': '10k – 12k'},
    ],
    'an-xiumaihd': [
        {'n': 'Bánh mì xíu mại chén (2 viên + da heo)', 'p': '15k – 25k'},
        {'n': 'Chả Huế / chả cây thêm', 'p': '6k/cây'},
        {'n': 'Bánh mì giòn thêm', 'p': '2k/ổ'},
        {'n': 'Sữa chua phô mai / sữa đậu nành', 'p': '10k – 15k'},
    ],
    'an-xiumai': [
        {'n': 'Bánh mì xíu mại chén nóng', 'p': '20k – 30k'},
        {'n': 'Chả lụa / da heo gọi thêm', 'p': '10k – 15k'},
        {'n': 'Sữa đậu nành nóng', 'p': '10k – 15k'},
    ],
    'an-banhuotlong': [
        {'n': 'Bánh ướt lòng gà truyền thống', 'p': '35k – 45k'},
        {'n': 'Phần đặc biệt (nhiều gà + trứng non)', 'p': '50k – 65k'},
        {'n': 'Gỏi gà / cháo lòng gà', 'p': '35k – 55k'},
    ],
    'an-banhuot': [
        {'n': 'Bánh ướt lòng gà thường', 'p': '35k – 45k'},
        {'n': 'Bánh ướt đùi gà / trứng non', 'p': '50k – 65k'},
        {'n': 'Sữa đậu nành / trà đá', 'p': '5k – 15k'},
    ],
    'an-banhuotthao': [
        {'n': 'Bánh ướt lòng gà xé', 'p': '35k – 45k'},
        {'n': 'Phần đặc biệt thêm trứng non', 'p': '50k – 60k'},
        {'n': 'Lòng gà thêm', 'p': '20k – 30k'},
    ],
    'an-nembahung': [
        {'n': 'Phần nem nướng cuốn (kèm tương đậu)', 'p': '40k – 60k'},
        {'n': 'Chả ram giòn / nem thêm', 'p': '20k – 35k'},
        {'n': 'Trà atiso / nước ngọt', 'p': '15k – 25k'},
    ],
    'an-banhcanh': [
        {'n': 'Bánh canh chả cá / giò heo (từ 11:30)', 'p': '30k – 45k'},
        {'n': 'Bún bò Huế (buổi sáng)', 'p': '35k – 50k'},
        {'n': 'Mì Quảng gà / heo (buổi sáng)', 'p': '35k – 45k'},
    ],
    'an-banhtrang': [
        {'n': 'Bánh tráng trứng thập cẩm', 'p': '25k – 35k'},
        {'n': 'Bánh tráng bò khô / phô mai / hải sản', 'p': '30k – 45k'},
        {'n': 'Sữa đậu nành / nước ép', 'p': '15k – 25k'},
    ],
    'an-phobang': [
        {'n': 'Phở tái / nạm / gân', 'p': '45k – 60k'},
        {'n': 'Phở đặc biệt thập cẩm', 'p': '60k – 65k'},
        {'n': 'Quẩy / trứng chần', 'p': '5k – 10k'},
    ],
    'an-phohieu': [
        {'n': 'Phở tái / chín / gầu', 'p': '45k – 60k'},
        {'n': 'Phở đặc biệt tô lớn', 'p': '60k – 65k'},
        {'n': 'Trứng chần / bò viên thêm', 'p': '10k – 15k'},
    ],
    'an-bunbocong': [
        {'n': 'Bún bò tái / nạm / chả Huế', 'p': '45k – 55k'},
        {'n': 'Bún bò giò heo đầy đủ', 'p': '55k – 65k'},
        {'n': 'Chả thêm / sữa đậu nành', 'p': '10k – 15k'},
    ],
    'an-bunrieucolan': [
        {'n': 'Bún riêu cua thường', 'p': '35k – 40k'},
        {'n': 'Bún riêu đầy đủ (giò + chả cây)', 'p': '45k – 50k'},
        {'n': 'Chả thêm / trà đá', 'p': '5k – 10k'},
    ],
    'an-banhminga': [
        {'n': 'Bánh mì thịt pate đặc biệt', 'p': '20k – 30k'},
        {'n': 'Bánh mì xíu mại / chả', 'p': '25k – 35k'},
        {'n': 'Sữa tươi / cà phê mang đi', 'p': '15k – 25k'},
    ],
    'an-ganuong': [
        {'n': 'Gà ta nướng nguyên con', 'p': '280k – 360k/con'},
        {'n': 'Cơm lam ống tre', 'p': '25k – 40k/ống'},
        {'n': 'Rau rừng xào tỏi / khoai nướng', 'p': '40k – 70k'},
    ],
    'an-kembo': [
        {'n': 'Kem bơ truyền thống (bơ sáp + kem dừa)', 'p': '25k – 30k'},
        {'n': 'Kem bơ sầu riêng', 'p': '40k – 50k'},
        {'n': 'Chè thái / rau câu trái dừa / flan', 'p': '15k – 40k'},
    ],
    'an-kemphung': [
        {'n': 'Kem bơ sáp đặc biệt', 'p': '30k – 40k'},
        {'n': 'Kem bơ sầu riêng', 'p': '40k – 50k'},
        {'n': 'Yaourt phô mai / sinh tố trái cây', 'p': '15k – 35k'},
    ],
    'an-suadaunanh': [
        {'n': 'Sữa đậu nành / đậu xanh / đậu phộng nóng', 'p': '12k – 20k'},
        {'n': 'Sữa bò tươi nóng', 'p': '15k – 20k'},
        {'n': 'Bánh su / bánh tiêu / bánh ngọt kèm', 'p': '8k – 15k'},
    ],
    'an-dungbeo': [
        {'n': 'Sữa đậu nành / mè đen nóng', 'p': '12k – 20k'},
        {'n': 'Sữa đậu xanh / đậu phộng', 'p': '15k – 20k'},
        {'n': 'Bánh ngọt ăn kèm đêm', 'p': '8k – 15k'},
    ],
    'an-chehe': [
        {'n': 'Chè trôi nước / chè bắp nóng', 'p': '15k – 25k'},
        {'n': 'Chè đậu ván / đậu ngự', 'p': '15k – 25k'},
        {'n': 'Chè thập cẩm lạnh', 'p': '20k – 30k'},
    ],
    'cf-gocctung': [
        {'n': 'Cà phê phin / sữa đá', 'p': '40k – 50k'},
        {'n': 'Trà đào / trà gừng mật ong nóng', 'p': '45k – 65k'},
        {'n': 'Sô-cô-la nóng / Matcha latte', 'p': '50k – 65k'},
        {'n': 'Bánh ngọt ăn kèm', 'p': '35k – 55k'},
    ],
    'cf-loicuagio': [
        {'n': 'Cà phê kem muối / bạc xỉu', 'p': '70k – 85k'},
        {'n': 'Trà trái cây / trà gừng ấm', 'p': '75k – 100k'},
        {'n': 'Cacao nóng ngắm thung lũng đèn', 'p': '80k – 95k'},
    ],
    'cf-lululola': [
        {'n': 'Cà phê / trà / đá xay (ngày không show)', 'p': '40k – 80k'},
        {'n': 'Vé minishow acoustic (đã gồm 1 nước)', 'p': '350k – 1.600k/người'},
        {'n': 'Bánh ngọt / đồ ăn nhẹ', 'p': '45k – 75k'},
    ],
    'cf-tuimoto': [
        {'n': 'Cà phê pha máy / cold brew', 'p': '45k – 65k'},
        {'n': 'Trà hoa cúc / trà atiso nóng', 'p': '50k – 70k'},
        {'n': 'Bánh tiramisu / croissant', 'p': '45k – 65k'},
    ],
    'cf-maylangthang': [
        {'n': 'Đồ uống quán ngày thường (không show)', 'p': '50k – 100k'},
        {'n': 'Vé "Chiều nhạc trên mây" (gồm 1 nước)', 'p': '200k – 2.500k/người'},
        {'n': 'Bánh ngọt nhẹ', 'p': '45k – 70k'},
    ],
    'cf-thongoi': [
        {'n': 'Cà phê sữa / Americano nóng', 'p': '50k – 65k'},
        {'n': 'Trà đào cam sả / trà gừng quế', 'p': '55k – 75k'},
        {'n': 'Cacao nóng / sữa tươi trân châu', 'p': '55k – 75k'},
    ],
    'cf-laviet': [
        {'n': 'Arabica Cầu Đất Pour-over / Drip', 'p': '55k – 80k'},
        {'n': 'Espresso / Latte / Cappuccino', 'p': '45k – 65k'},
        {'n': 'Cold brew / cà phê đóng chai', 'p': '50k – 75k'},
        {'n': 'Cà phê hạt rang mang về', 'p': '160k – 320k/gói'},
    ],
    'cf-tung': [
        {'n': 'Cà phê phin đen / sữa nóng', 'p': '35k – 45k'},
        {'n': 'Sữa chua phô mai trứ danh', 'p': '20k – 30k'},
        {'n': 'Trà chanh nóng / cacao nóng', 'p': '35k – 55k'},
    ],
    'cf-still': [
        {'n': 'Cà phê kem muối / latte nóng', 'p': '45k – 65k'},
        {'n': 'Matcha Nhật / trà yuzu', 'p': '55k – 75k'},
        {'n': 'Bánh mì nướng / bánh ngọt kiểu Nhật', 'p': '35k – 65k'},
    ],
    'cf-ancafe': [
        {'n': 'Cà phê sữa / cold brew cam', 'p': '45k – 65k'},
        {'n': 'Trà thảo mộc / sinh tố bơ', 'p': '50k – 75k'},
        {'n': 'Bữa sáng / bánh mì ốp la', 'p': '50k – 80k'},
    ],
    'cf-melinh': [
        {'n': 'Cà phê phin nguyên chất / chồn', 'p': '55k – 95k'},
        {'n': 'Trà nóng / sinh tố trái cây', 'p': '55k – 85k'},
        {'n': 'Bánh ngọt / cơm lam ăn nhẹ', 'p': '40k – 80k'},
    ],
    'cf-woodstock': [
        {'n': 'Cà phê sữa / bạc xỉu / cold brew', 'p': '45k – 65k'},
        {'n': 'Trà trái cây / cacao nóng', 'p': '50k – 75k'},
        {'n': 'Bánh ngọt ngồi chill tối', 'p': '40k – 60k'},
    ],
    'an-banhuotchong': [
        {'n': 'Bánh ướt nóng xếp chồng (tính theo đĩa)', 'p': '3k – 5k/đĩa'},
        {'n': 'Thịt nướng / nem chua / chả cốm ăn kèm', 'p': '25k – 45k/đĩa'},
        {'n': 'Combo bánh ướt chồng đầy đủ 1 người', 'p': '45k – 70k'},
    ],
    'an-banhbeobahuong': [
        {'n': 'Phần bánh bèo chén chấy tôm & da heo', 'p': '30k – 40k'},
        {'n': 'Chả lụa / bánh bột lọc gọi thêm', 'p': '10k – 20k'},
        {'n': 'Sữa đậu nành / trà nóng', 'p': '10k – 15k'},
    ],
    'an-comnieunhungoc': [
        {'n': 'Cơm niêu cháy giòn', 'p': '20k – 25k/niêu'},
        {'n': 'Cá bống kho tộ / thịt kho tiêu / gà kho gừng', 'p': '85k – 145k'},
        {'n': 'Canh atiso hầm giò heo / rau xào Đà Lạt', 'p': '65k – 130k'},
    ],
    'an-banhmichaoicolor': [
        {'n': 'Bánh mì chảo thập cẩm (trứng, xíu mại, pate, phô mai)', 'p': '55k – 75k'},
        {'n': 'Bánh mì chảo bò sốt tiêu đen', 'p': '65k – 80k'},
        {'n': 'Sữa đậu nành / trà đào / cà phê sáng', 'p': '20k – 35k'},
    ],
    'an-bunbothientrang': [
        {'n': 'Bún bò tái nạm / gân chả', 'p': '50k – 60k'},
        {'n': 'Bún bò đặc biệt giò heo', 'p': '65k – 75k'},
        {'n': 'Chả Huế thêm / trà atiso', 'p': '10k – 15k'},
    ],
    'an-nemhungvan': [
        {'n': 'Phần nem nướng cuốn đầy đủ + tương đậu', 'p': '45k – 60k'},
        {'n': 'Nem nướng / ram giòn gọi thêm', 'p': '25k – 35k'},
        {'n': 'Nước sâm / trà atiso', 'p': '12k – 20k'},
    ],
    'an-yaourt48': [
        {'n': 'Yaourt phô mai nhà làm', 'p': '10k – 12k/hũ'},
        {'n': 'Trứng gà lòng đào muối tiêu chanh', 'p': '10k/quả'},
        {'n': 'Bánh flan / sữa chua nếp cẩm', 'p': '12k – 18k'},
    ],
    'an-kembonari': [
        {'n': 'Kem bơ sáp Nari truyền thống', 'p': '30k – 35k'},
        {'n': 'Kem bơ sầu riêng / kem bơ dừa tươi', 'p': '40k – 55k'},
        {'n': 'Trái cây tô / yaourt phô mai', 'p': '25k – 40k'},
    ],
    'an-banhtrang46': [
        {'n': 'Bánh tráng trứng cút phô mai khô bò', 'p': '25k – 35k'},
        {'n': 'Bánh tráng đặc biệt hải sản / pate', 'p': '35k – 45k'},
        {'n': 'Sữa đậu nành nóng / trà tắc', 'p': '12k – 18k'},
    ],
    'nh-tuytuulau': [
        {'n': 'Hàn Băng Chưởng (bò nướng đá nóng)', 'p': '165k – 220k'},
        {'n': 'Lẩu kiếm hiệp / lẩu gà tiềm ớt hiểm', 'p': '240k – 340k/nồi'},
        {'n': 'Ếch xào lăn / sườn nướng ngũ vị', 'p': '120k – 180k'},
        {'n': 'Rượu táo mèo / rượu nếp uống bát', 'p': '80k – 140k/bình'},
    ],
    'nh-gatuktuk': [
        {'n': 'Gà nướng sốt tiêu xanh (nửa con / nguyên con)', 'p': '160k – 310k'},
        {'n': 'Gà nướng mắm nhĩ / gà nướng ngũ vị', 'p': '160k – 310k'},
        {'n': 'Cơm lam ống tre / khoai tây lắc / gỏi gà', 'p': '35k – 85k'},
    ],
    'nh-cutkitbbq': [
        {'n': 'Set nướng than hoa BBQ nhóm (bò, heo, hải sản)', 'p': '240k – 450k'},
        {'n': 'Lẩu thái hải sản / lẩu kim chi', 'p': '190k – 280k/nồi'},
        {'n': 'Bia tươi / nước ngọt / rau nấm thêm', 'p': '20k – 40k'},
    ],
    'nh-nuongchu': [
        {'n': 'Bò tơ nướng ngói / ba chỉ ướp ngũ vị', 'p': '110k – 180k/đĩa'},
        {'n': 'Vú heo nướng chao / mực nướng sa tế', 'p': '110k – 170k/đĩa'},
        {'n': 'Lẩu nóng nhậu đêm kèm rau Đà Lạt', 'p': '180k – 260k/nồi'},
    ],
    'cf-cacaooi': [
        {'n': 'Cacao nóng nguyên chất / cacao sữa đá', 'p': '40k – 55k'},
        {'n': 'Cacao kem trứng / cacao matcha', 'p': '50k – 65k'},
        {'n': 'Bánh brownie / tiramisu cacao', 'p': '45k – 65k'},
    ],
    'cf-bluedream': [
        {'n': 'Croissant bơ / Pain au chocolat nướng nóng', 'p': '35k – 65k'},
        {'n': 'Bánh ngọt Âu / tart trái cây theo ngày', 'p': '55k – 85k'},
        {'n': 'Cà phê latte / trà hoa quả nóng', 'p': '45k – 65k'},
    ],
    'nh-nabito': [
        {'n': 'Phòng hát nhóm (chia 6 người)', 'p': '200k – 350k/giờ'},
        {'n': 'Bia / nước ngọt / nước suối', 'p': '25k – 45k/lon'},
        {'n': 'Đĩa trái cây / đồ ăn vặt nhâm nhi', 'p': '90k – 180k'},
    ],
}

VIEW_EXACT = {
    'cf-gocctung': 'Hẻm dốc nhìn thẳng xuống rừng thông và ánh đèn thành phố đầu đèo Prenn, cực chill hoàng hôn & buổi tối.',
    'cf-loicuagio': 'View 360° ôm trọn thung lũng nhà kính Xóm Lèo – Trại Mát, buổi tối rực sáng ánh đèn vàng.',
    'cf-kong': 'Nhà gỗ mộc trên đồi Dã Chiến, không gian yên tĩnh, nhìn xa về ánh đèn phố về đêm.',
    'cf-thongoi': 'Lọt thỏm giữa đồi thông đầu đường 3/4, buổi tối lên đèn vàng ấm áp nhìn ra rừng thông.',
    'cf-ocuamuadong': 'Nhà gỗ vintage có ban công thoáng ngắm sườn đồi và đèn phố về đêm.',
    'cf-maylangthang': 'Sân khấu gỗ ngoài trời giữa thung lũng Hoàng Hoa Thám, view rộng, tối có đèn & nhạc sống (theo lịch show).',
    'cf-cobong': 'Không gian Đà Lạt xưa ấm cúng trong nhà, hợp ngồi trò chuyện & trú mưa tối.',
    'cf-horizonview': 'Sân thượng trên cao đầu đèo Prenn, tầm nhìn thẳng rừng thông và thung lũng đèn.',
    'cf-thunglungden': 'Nhìn trực diện thung lũng nhà kính Trại Mát lên đèn rực rỡ ban đêm.',
    'cf-woodstock': 'Nhà gỗ phong cách acoustic ấm áp ngay trung tâm Bùi Thị Xuân, mở khuya tới 22:30.',
    'cf-tuimoto': 'Nhà kính retro giữa vườn cúc họa mi nhìn xuống thung lũng nhà lồng Trại Mát.',
    'cf-cheoveooo': 'Nhà gỗ mộc hẻm Dã Chiến nhìn thẳng xuống thung lũng đón hoàng hôn rực rỡ.',
    'cf-changvang': 'Sân hiên gỗ cao thoáng ngắm hoàng hôn & đèn vàng khu Hoàng Hoa Thám.',
    'cf-kimochi': 'Quán gỗ mộc giữa đồi thông P.10, hợp ngắm chiều tà và tối yên tĩnh.',
    'cf-chiecla': 'Dốc số 9 Trại Mát chuyên ngắm hoàng hôn đổ bóng xuống đồi nhà kính.',
    'cf-laviet': 'Xưởng rang specialty Arabica rộng rãi trong nhà (không phải quán view đồi), tập trung chất lượng hạt.',
    'cf-tung': 'Quán di sản từ cuối thập niên 1950 ngay Khu Hòa Bình, không gian hoài cổ trong nhà, nhạc Trịnh.',
    'cf-still': 'Tổ hợp nhà gỗ sân vườn phong cách Nhật yên tĩnh gần Ga Đà Lạt, có mái che trú mưa.',
    'cf-ancafe': 'Sân vườn xanh mát thoáng rộng ngay trung tâm, dễ ngồi nhóm 6 người, có khu trong nhà.',
    'cf-melinh': 'View 360° xuống hồ & đồi cà phê xanh mướt cung đèo Tà Nung, kèm khu rang xay tại chỗ.',
    'cf-doimotnguoi': 'Nhà kính nhỏ nằm giữa mặt hồ trong rừng thông hướng Tuyền Lâm – đèo Prenn.',
    'cf-intheforest': 'Nhà gỗ mộc nằm kín trong rừng thông đường Khe Sanh, tách biệt và yên bình.',
    'cf-wildernest': 'Thôn quê giữa đồi thông và suối nhỏ đèo Tà Nung, thoáng rộng gần thiên nhiên.',
    'cf-gach': 'Không gian mộc kiểu cũ trên đèo Tà Nung, view thung lũng cây xanh mát mắt.',
    'cf-meli': 'Thư quán ấm cúng có sách & nhạc nhẹ ngay trung tâm Trần Hưng Đạo.',
    'cf-cacaooi': 'Tiệm cacao nhỏ xinh tông cam ấm áp ngay gần Chợ Đà Lạt, có chỗ ngồi trong nhà tránh lạnh & mưa.',
    'cf-bluedream': 'Tiệm bánh Âu sân vườn xanh mát và phòng kính ấm cúng đường Vạn Hạnh, ngập ánh nắng sáng.',
}

TICKETS_EXACT = {
    'ci-datanla': [
        {'n': 'Vé vào cổng người lớn (trẻ <1m miễn phí)', 'p': '80k/người'},
        {'n': 'Máng trượt xuyên rừng Alpine Coaster', 'p': '50k – 110k'},
        {'n': 'Cáp treo (1 chiều / khứ hồi)', 'p': '70k – 120k'},
        {'n': 'Zipline / High Rope Course', 'p': 'Tính riêng tại quầy'},
    ],
    'ci-gadalat': [
        {'n': 'Vé tham quan nhà ga (gồm ảnh / móc khóa)', 'p': '50k/người'},
        {'n': 'Vé tàu cổ Đà Lạt – Trại Mát (1 chiều)', 'p': '78k/người (miễn vé cổng)'},
        {'n': 'Vé tàu cổ khứ hồi', 'p': '119k/người (miễn vé cổng)'},
    ],
    'ci-duongham': [
        {'n': 'Vé vào cổng người lớn (gồm hồ vô cực)', 'p': '120k/người'},
        {'n': 'Vé trẻ em (1m – 1.2m)', 'p': '30k – 50k'},
    ],
    'ci-vuonhoa': [
        {'n': 'Vé vào cổng người lớn', 'p': '100k/người'},
        {'n': 'Vé trẻ em (dưới 1.2m)', 'p': '50k/người'},
    ],
    'ci-thunglungty': [
        {'n': 'Vé tham quan cơ bản + xe điện / pedalo', 'p': '250k – 350k/người'},
        {'n': 'Vé trẻ em', 'p': '125k – 150k'},
        {'n': 'Combo kèm Cầu kính Ngàn Thông', 'p': 'Từ 400k+/người'},
    ],
    'ci-dinh3': [
        {'n': 'Vé tham quan người lớn', 'p': '40k – 60k/người'},
        {'n': 'Vé trẻ em (trẻ <1m miễn phí)', 'p': '20k – 40k'},
    ],
    'may-caugo': [
        {'n': 'Vé vào cổng khu vực cầu gỗ', 'p': '30k – 50k/người'},
        {'n': 'Combo vé + cà phê sáng sớm', 'p': '80k – 120k/người'},
        {'n': 'Gửi xe máy', 'p': '5k – 10k'},
    ],
    'may-caudat': [
        {'n': 'Tham quan đồi chè Cầu Đất', 'p': 'Miễn phí'},
        {'n': 'Khu săn mây / đồ uống tại đồi chè', 'p': '40k – 90k'},
    ],
    'may-binhminhoi': [
        {'n': 'Đồ uống săn mây sáng sớm (đã gồm view)', 'p': '40k – 75k/món'},
        {'n': 'Món đặc biệt / tối acoustic', 'p': 'Tối đa ~100k'},
    ],
    'may-xuongrong': [
        {'n': 'Đồ uống vào ngắm cảnh / săn mây', 'p': '45k – 85k/người'},
    ],
    'may-giocaudat': [
        {'n': 'Đồ uống săn mây QL20', 'p': '45k – 85k/người'},
    ],
    'may-diffhouse': [
        {'n': 'Đồ uống ngắm thung lũng mây Cầu Đất', 'p': '50k – 90k/người'},
    ],
    'ci-robin': [
        {'n': 'Lên đồi ngắm cảnh bằng xe máy', 'p': 'Miễn phí'},
        {'n': 'Cáp treo Đồi Robin – Thiền viện Trúc Lâm', 'p': '100k – 120k (khứ hồi)'},
    ],
}

def _extract_addr(p):
    gm = str(p.get('gmaps') or '').strip()
    if ',' in gm:
        parts = [x.strip() for x in gm.split(',') if x.strip()]
        if len(parts) >= 3:
            # Bỏ tên quán ở đầu nếu có chứa địa chỉ cụ thể ở sau
            return ', '.join(parts[1:]) if any(ch.isdigit() for ch in parts[1]) or 'phường' in parts[1].lower() or 'đường' in parts[1].lower() or 'đèo' in parts[1].lower() or 'hồ ' in parts[1].lower() else gm
    return gm

def _pick_gallery(p):
    main = p['img']
    cat = p.get('cat', '')
    nm = p.get('name', '').lower()
    extras = []
    if cat == 'cafe':
        extras = ['cf_night3', 'cf_sunset', 'pine2'] if p.get('nightView') else ['cf_spec', 'cf_wood', 'pine1']
    elif cat == 'may':
        extras = ['cloud1', 'cloud2', 'cloud3', 'tea1']
    elif cat == 'checkin':
        extras = ['lake1', 'pine1', 'flower1', 'cloud1']
    elif 'lẩu' in nm:
        extras = ['hotpot1', 'hotpot2', 'market1']
    elif 'nướng' in nm:
        extras = ['bbq1', 'bbq2', 'snack1']
    elif cat == 'nhau':
        extras = ['hotpot1', 'bbq1', 'seafood']
    else:
        extras = ['snack1', 'pho1', 'dessert']
    out_g = [main]
    for k in extras:
        u = IMG_POOL[k]
        if u not in out_g:
            out_g.append(u)
        if len(out_g) >= 3:
            break
    return out_g

def _pick_menu(p):
    pid = p['id']
    if pid in MENU_EXACT:
        return MENU_EXACT[pid]
    lo, hi = p.get('p', [0, 0])
    rng = f'{lo}k – {hi}k' if hi and hi != lo else (f'~{hi}k' if hi else 'Tuỳ món')
    cat = p.get('cat', '')
    if cat == 'cafe':
        return [
            {'n': 'Cà phê phin / sữa đá / bạc xỉu', 'p': f'{max(30, lo)}k – {max(45, lo+15)}k'},
            {'n': 'Trà trái cây / trà gừng nóng', 'p': f'{max(40, lo+5)}k – {max(55, hi)}k'},
            {'n': 'Cacao / matcha nóng / bánh ngọt', 'p': rng},
        ]
    if cat == 'nhau':
        return [
            {'n': 'Món chính / lẩu / nướng nhóm', 'p': f'{max(120, lo)}k – {max(220, hi*2)}k'},
            {'n': 'Món nhậu ăn kèm / khai vị', 'p': '50k – 120k'},
            {'n': 'Nước ngọt / bia / rau thêm', 'p': '15k – 35k'},
        ]
    if cat == 'an':
        return [
            {'n': 'Món đặc trưng của quán (phần thường)', 'p': f'{lo}k'},
            {'n': 'Phần đặc biệt / đầy đủ topping', 'p': f'{hi}k'},
            {'n': 'Món gọi thêm / sữa đậu nành', 'p': '10k – 20k'},
        ]
    return None

def _pick_view(p):
    if p.get('cat') != 'cafe':
        return None
    if p['id'] in VIEW_EXACT:
        return VIEW_EXACT[p['id']]
    if p.get('nightView'):
        return 'View đồi thông & ánh đèn Đà Lạt buổi tối, thoáng rộng, hợp ngồi chill sau bữa ăn.'
    if p.get('rain'):
        return 'Không gian trong nhà ấm cúng, che mưa tốt, hợp ngồi trò chuyện nhóm.'
    return f"Không gian cà phê đặc trưng khu vực {src['zones'].get(p.get('zone'), 'Đà Lạt')}, thoáng mát."

def _pick_tickets(p):
    if p.get('cat') not in ('may', 'checkin'):
        return None
    if p['id'] in TICKETS_EXACT:
        return TICKETS_EXACT[p['id']]
    lo, hi = p.get('p', [0, 0])
    if hi <= 0:
        return [
            {'n': 'Vé vào cổng tham quan', 'p': 'Miễn phí'},
            {'n': 'Gửi xe máy', 'p': '5k – 10k'},
        ]
    rng = f'{lo}k – {hi}k/người' if lo and lo != hi else f'{hi}k/người'
    return [
        {'n': 'Vé vào cổng / chi phí tham quan', 'p': rng},
        {'n': 'Gửi xe máy', 'p': '5k – 10k'},
    ]

seen = set()
out = []
for p in places:
    if p['id'] in seen:
        continue
    seen.add(p['id'])
    if p.get('cat') == 'o':
        continue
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
    p['gmaps'] = _make_gmaps_query(p)
    p['addr'] = _extract_addr(p)
    p['img'] = _pick_img(p)
    p['gallery'] = _pick_gallery(p)
    menu = _pick_menu(p)
    if menu:
        p['menu'] = menu
    view = _pick_view(p)
    if view:
        p['view'] = view
    tickets = _pick_tickets(p)
    if tickets:
        p['tickets'] = tickets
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
    'center': {'lat': 11.9412, 'lng': 108.4348, 'name': 'Home chính (khu trung tâm · ẩn vị trí)', 'masked': True, 'radiusM': 280},
    'homeSub': {
        'id': 'home-sub',
        'name': "Home phụ · L'amie Hotel & Studio",
        'addr': '38/5 Đ. Trần Phú, Phường 4, Đà Lạt, Lâm Đồng',
        'lat': 11.9379733,
        'lng': 108.4324086,
        'link': 'https://www.google.com/maps/place/38%2F5+%C4%90.+Tr%E1%BA%A7n+Ph%C3%BA,+Xu%C3%A2n+H%C6%B0%C6%A1ng+-+%C4%90%C3%A0+L%E1%BA%A1t,+L%C3%A2m+%C4%90%E1%BB%93ng,+Vi%E1%BB%87t+Nam/@11.9379748,108.4316649,18z/data=!3m1!4b1!4m6!3m5!1s0x317113320dfc957d:0x247e711fafc10d47!8m2!3d11.9379733!4d108.4324086!16s%2Fg%2F11f5h43519',
    },
    'tripLogistics': {
        'group2': {
            'title': '11/1 · 12:00 – 24:00 (Nhóm 2 lên trước)',
            'members': 'Xào Bò (Thạch) & Trunk',
            'note': "Lên trước nên không cần đóng tiền xe chung · Check-in Home phụ (L'amie Hotel & Studio, 38/5 Trần Phú) & đi thuê xe máy.",
        },
        'group1': {
            'title': '11/1 · 20:00 → 12/1 · ~03:00 (Nhóm 1)',
            'members': 'Các thành viên còn lại',
            'note': 'Tới Đà Lạt tầm 3h sáng 12/1 · hội quân cùng xe từ Home phụ sang Home chính (khu trung tâm · ẩn vị trí) cất đồ rồi đi Ngày 1.',
        },
        'departure': {
            'title': 'Tối 14/1 → Tối 15/1 (Lịch kết thúc & về SG)',
            'members': 'Đầy đủ cả nhóm',
            'note': 'Tối 14/1 sang nhà Thạch (Xào Bò) nghỉ lại · Tối 15/1 lên xe từ Đà Lạt về lại Sài Gòn.',
        },
    },
    'places': out,
    'rain': src['rain'],
    'plan': {
        'd1': {'start': 'home', 'startT': 240, 'stops': [
            {'id': 'may-honbo', 'w': 'dawn', 'alt': 'may-binhminhoi'},
            {'id': 'cf-tuimoto', 'w': 'day', 'alt': 'cf-cheoveooo'},
            {'id': 'an-banhcanle', 'w': 'breakfast', 'alt': 'an-banhcancaybo'},
            {'id': 'nh-cuduc', 'w': 'dinner', 'alt': 'an-lau668'},
            {'id': 'cf-tung', 'w': 'night', 'alt': 'cf-gocctung'},
        ]},
        'd2': {'start': 'home', 'startT': 480, 'stops': [
            {'id': 'an-banhcanh', 'w': 'breakfast', 'alt': 'an-banhuotthao'},
            {'id': 'ci-truclamview', 'w': 'day', 'alt': 'ci-robin'},
            {'id': 'ci-tuyenlam', 'w': 'day', 'alt': 'cf-doimotnguoi'},
            {'id': 'nh-laude', 'w': 'dinner', 'alt': 'nh-oc33'},
            {'id': 'cf-gocctung', 'w': 'night', 'alt': 'cf-lululola'},
        ]},
        'd3': {'start': 'home', 'startT': 480, 'stops': [
            {'id': 'an-xiumaihd', 'w': 'breakfast', 'alt': 'an-banhminga'},
            {'id': 'ci-gadalat', 'w': 'day', 'alt': 'ci-nhathoconga'},
            {'id': 'cf-intheforest', 'w': 'day', 'alt': 'cf-laviet'},
            {'id': 'an-nembahung', 'w': 'lunch', 'alt': 'an-banhtrang'},
            {'id': 'nh-laubobatoa', 'w': 'dinner', 'alt': 'nh-laubohanh'},
            {'id': 'cf-lululola', 'w': 'night', 'alt': 'cf-thongoi'},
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
