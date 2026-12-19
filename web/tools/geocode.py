import json, time, urllib.parse, urllib.request, sys
Q = {
 "bus": ["Bến xe liên tỉnh Đà Lạt"],
 "may-caudat": ["Cầu Đất Farm"],
 "may-diffhouse": ["The Diff House's Đà Lạt", "Diff House Cầu Đất"],
 "may-giocaudat": ["Gió Cầu Đất Coffee"],
 "may-binhminhoi": ["Bình Minh Ơi cà phê Đà Lạt"],
 "may-xuongrong": ["Hoa Xương Rồng cà phê Đà Lạt", "Cafe Xương Rồng Đà Lạt"],
 "may-thienphucduc": ["Đồi Thiên Phúc Đức"],
 "may-daphu": ["Đồi Đa Phú Đà Lạt"],
 "cf-thanhthoi": ["Ngày Thảnh Thơi cà phê Đà Lạt"],
 "cf-wildernest": ["Wilder-nest Tà Nung", "Wildernest Đà Lạt"],
 "cf-gach": ["Gạch since 1988 Tà Nung", "Gạch Cafe Tà Nung"],
 "cf-maycoffee": ["Mây Coffee Samten Hills"],
 "cf-hoanghonchieu": ["Hoàng Hôn Chiều cà phê Đà Lạt"],
 "cf-kimochi": ["Kimochi Coffee Đà Lạt"],
 "cf-meli": ["Mêli Thư Quán Đà Lạt"],
 "cf-lululola": ["Lululola Coffee Đà Lạt"],
 "cf-lungchung": ["Lưng Chừng cà phê Đà Lạt"],
 "cf-buivanngo": ["Bùi Văn Ngọ Coffee Đà Lạt"],
 "an-nembahung": ["Nem nướng Bà Hùng Đà Lạt"],
 "an-xiumai": ["Bánh mì xíu mại Hồng Đà Lạt"],
 "an-banhuot": ["Bánh ướt lòng gà Trang Đà Lạt"],
 "an-banhcanh": ["Bánh canh Xuân An Đà Lạt"],
 "an-taongo": ["Lẩu gà lá é Tao Ngộ Đà Lạt"],
 "an-lau668": ["Lẩu gà lá é 668 Đà Lạt"],
 "nh-oc1c": ["Quán ốc 1C Đà Lạt"],
 "nh-laude": ["Lẩu dê Tay Cầm Ngân Đà Lạt"],
 "ci-hxh": ["Hồ Xuân Hương Đà Lạt"],
 "ci-lamvien": ["Quảng trường Lâm Viên Đà Lạt"],
 "ci-cogiang": ["Đường Cô Giang Đà Lạt"],
 "ci-robin": ["Đồi Robin Đà Lạt"],
 "ci-tuyenlam": ["Hồ Tuyền Lâm"],
 "ci-prenn": ["Thác Prenn Đà Lạt"],
 "chodalat": ["Chợ Đà Lạt"],
 "chodem": ["Chợ đêm Đà Lạt"],
 "ci-vanthanh": ["Vạn Thành Hill Đà Lạt"],
 "ci-voanh": ["Đồi Vô Ảnh Đà Lạt"],
 "ci-lactiengioi": ["Lạc Tiên Giới Đà Lạt"],
}
def ok(lat, lon): return 11.80 < lat < 12.05 and 108.30 < lon < 108.65
out = {}
for k, qs in Q.items():
    hit = None
    for q in qs:
        url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({"q": q, "format": "json", "limit": 3, "viewbox": "108.30,12.05,108.65,11.80", "bounded": 1})
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "dalat-trip-planner/1.0"}), timeout=20))
        except Exception as e:
            r = []
        time.sleep(1.1)
        for x in r:
            if ok(float(x["lat"]), float(x["lon"])):
                hit = {"lat": float(x["lat"]), "lng": float(x["lon"]), "found": x["display_name"][:70]}; break
        if hit: break
    out[k] = hit
    print(k, "->", (hit["lat"], hit["lng"], hit["found"][:40]) if hit else None, flush=True)
json.dump(out, open("tools/coords.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
