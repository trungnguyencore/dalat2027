import json, hashlib, re
src = json.load(open('tools/places_src.json', encoding='utf-8'))
geo = json.load(open('tools/coords.json', encoding='utf-8'))

def jit(pid, s=0.004):
    h = int(hashlib.md5(pid.encode()).hexdigest(), 16)
    return ((h % 2000) / 1000 - 1) * s, (((h // 2000) % 2000) / 1000 - 1) * s

BASE = {'tt': (11.9434, 108.4372), 'caudat': (11.8847, 108.5633), 'tanung': (11.9190, 108.3790),
        'tuyenlam': (11.9000, 108.4300), 'bac': (11.9821, 108.4041)}
EXACT = {  # toạ độ tìm được trên OpenStreetMap hoặc từ link Maps nhóm gửi
 'bus': geo['bus'], 'may-caudat': geo['may-caudat'], 'ci-tuyenlam': geo['ci-tuyenlam'],
 'nh-chodem': geo['chodem'], 'cf-lululola': geo['cf-lululola'], 'cf-kimochi': geo['cf-kimochi'],
 'an-nembahung': geo['an-nembahung'], 'an-xiumai': geo['an-xiumai'], 'ci-lamvien': geo['ci-lamvien'],
 'ci-hxh': {'lat': 11.9429, 'lng': 108.4447}, 'may-daphu': {'lat': 11.9821, 'lng': 108.4041},
 'cf-gocctung': {'lat': 11.9198646, 'lng': 108.4419735},
}
DROP = {'ci-nuivoi', 'ci-linhphuoc', 'ci-truclam', 'cf-maycoffee', 'nh-homestay', 'an-ramen', 'ci-lactiengioi', 'ci-vanthanh', 'ci-voanh'}
RENAME = {'cf-chiecla': 'Hoàng Hôn Chiều'}

places = []
for p in src['places']:
    if p['id'] in DROP: continue
    places.append(p)
def add(**k): places.append(k)
add(id='cf-gocctung', name='Tiệm cà phê Góc của Tùng', cat='cafe', zone='tt', slots=['sunset'], open='Chiều – tối', p=[40, 70], new=None, trust=2,
    note='Hẻm 32 đường 3 Tháng 4, đầu đèo Prenn. Nổi tiếng ngắm hoàng hôn và nhìn xuống thành phố. Nhóm yêu cầu, link Maps do nhóm gửi.',
    src='https://mia.vn/cam-nang-du-lich/tiem-ca-phe-goc-cua-tung-22224', link='https://maps.app.goo.gl/BSyN4fcSfpFHDkVC6')
add(id='cf-lululola', name='Lululola Coffee+ (đầu đèo Prenn)', cat='cafe', zone='tt', slots=['day'], open='Ban ngày', p=[40, 70], new=None, trust=2,
    note='Cùng cụm đường 3/4 với Góc của Tùng, view đèo Prenn.', src='https://toplist.vn/top-list/quan-ca-phe-view-dep-va-chat-nhat-da-lat-12080.htm')
add(id='cf-lungchung', name='Lưng Chừng (hẻm 31/8 đường 3/4)', cat='cafe', zone='tt', slots=['day'], open='Ban ngày', p=[40, 70], new=None, trust=1,
    note='Cùng cụm đường 3/4. Chưa có nguồn xác nhận view đèo.', src='https://toplist.vn/top-list/quan-ca-phe-view-dep-va-chat-nhat-da-lat-12080.htm')
add(id='cf-buivanngo', name='Bùi Văn Ngọ Coffee (đường 3/4)', cat='cafe', zone='tt', slots=['day'], open='Ban ngày', p=[40, 70], new=None, trust=1,
    note='View thung lũng cây xanh. Foody ghi hơn 3 tháng chưa có tương tác mới, nên gọi hỏi còn mở không.', src='https://www.foody.vn/lam-dong/bui-van-ngo-coffee-duong-3-thang-4')
add(id='ci-tuyenlam', name='Hồ Tuyền Lâm', cat='checkin', zone='tuyenlam', slots=['day'], open='Tự do', p=[0, 0], new=None, trust=3,
    note='Miễn phí. Tháng 1 có thể có mai anh đào quanh hồ.', src='https://mia.vn/cam-nang-du-lich/co-mot-mua-hoa-mai-anh-dao-da-lat-no-ro-khi-xuan-sang-11344')
add(id='an-banhcan', name='Bánh căn', cat='an', zone='tt', slots=['breakfast'], open='Sáng', p=[40, 70], new=None, trust=3, note='Năm 2024 nhóm ăn bánh căn hết 390k cho 6 người.', src='')
add(id='nh-chodem', name='Chợ đêm Đà Lạt (ăn vặt)', cat='nhau', zone='tt', slots=['night'], open='17:00 – 23:00', p=[50, 100], new=None, trust=3,
    note='Sữa đậu nành nóng, bánh tráng, xiên nướng.', src='')
seen = set(); out = []
for p in places:
    if p['id'] in seen: continue
    seen.add(p['id'])
    if p['id'] == 'cf-chiecla': p['name'] = 'Hoàng Hôn Chiều'
    e = EXACT.get(p['id'])
    if e: p['lat'], p['lng'] = e['lat'], e['lng']; p['approx'] = False
    else:
        b = BASE.get(p['zone'], BASE['tt']); j = jit(p['id'], 0.006 if p['zone'] == 'tt' else 0.012)
        p['lat'], p['lng'] = round(b[0] + j[0], 5), round(b[1] + j[1], 5); p['approx'] = True
    # cụm đường 3/4 gần Góc của Tùng
    if p['id'] in ('cf-lungchung', 'cf-buivanngo'):
        j = jit(p['id'], 0.002); p['lat'], p['lng'] = round(11.9195 + j[0], 5), round(108.4425 + j[1], 5)
    # khung giờ mặc định
    c = p['cat']
    p['w'] = 'dawn' if c == 'may' else {'an': 'lunch', 'nhau': 'night'}.get(c, 'day')
    if p['id'] in ('an-xiumai', 'an-banhcan', 'an-banhuot'): p['w'] = 'breakfast'
    if p['id'] in ('an-taongo', 'an-lau668', 'nh-laude'): p['w'] = 'dinner'
    if p['id'] in ('cf-gocctung', 'cf-chiecla', 'cf-changvang'): p['w'] = 'sunset'
    if p['id'] in ('nh-chodem',): p['w'] = 'night'
    p.pop('slots', None)
    out.append(p)
# thứ tự: chỗ ở cuối
out.sort(key=lambda p: p['cat'] == 'o')
bus = {'id': 'bus', 'name': 'Bến xe liên tỉnh Đà Lạt', 'lat': geo['bus']['lat'], 'lng': geo['bus']['lng']}
data = {
 'updated': '2026-12-20',
 'members': src['members'], 'dates': ['2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17'],
 'fixed': src['fixed'], 'zones': src['zones'], 'bus': bus,
 'center': {'lat': 11.9434, 'lng': 108.4372, 'name': 'Chợ Đà Lạt (tạm, khi chưa chốt chỗ ở)'},
 'places': out, 'checklist': src['checklist'], 'rain': src['rain'], 'seeding': src['seeding'],
 'plan': {
  'd1': {'start': 'bus', 'startT': 300, 'stops': [
     {'id': 'may-xuongrong', 'w': 'early'}, {'id': 'an-banhcan', 'w': 'breakfast'}, {'id': 'ci-hxh', 'w': 'day'}, {'id': 'ci-lamvien', 'w': 'day'},
     {'id': 'an-nembahung', 'w': 'lunch'}, {'id': 'cf-lululola', 'w': 'day'}, {'id': 'cf-gocctung', 'w': 'sunset'},
     {'id': 'an-taongo', 'w': 'dinner'}, {'id': 'nh-chodem', 'w': 'night'}]},
  'd2': {'start': 'home', 'startT': None, 'stops': [
     {'id': 'may-caudat', 'w': 'dawn'}, {'id': 'may-diffhouse', 'w': 'breakfast'}, {'id': 'an-banhcanh', 'w': 'lunch'},
     {'id': 'cf-thanhthoi', 'w': 'day'}, {'id': 'ci-cogiang', 'w': 'day'}, {'id': 'nh-laude', 'w': 'dinner'}, {'id': 'nh-oc1c', 'w': 'night'}]},
  'd3': {'start': 'home', 'startT': 480, 'stops': [
     {'id': 'an-xiumai', 'w': 'breakfast'}, {'id': 'ci-tuyenlam', 'w': 'day'}, {'id': 'cf-wildernest', 'w': 'day'},
     {'id': 'an-ganuong', 'w': 'lunch'}, {'id': 'cf-chiecla', 'w': 'sunset'}, {'id': 'an-lau668', 'w': 'dinner'}]},
 }}
ids = {p['id'] for p in out}
for d in data['plan'].values():
    for s in d['stops']: assert s['id'] in ids, s
js = 'window.DATA = ' + json.dumps(data, ensure_ascii=False, indent=1).replace('<', '\\u003c') + ';\n'
open('data.js', 'w', encoding='utf-8').write(js)
print(len(out), 'places;', sum(p['approx'] for p in out), 'approx')
