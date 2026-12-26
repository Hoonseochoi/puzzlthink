# The practice shapes of 퍼즐하프: open to everyone, played as often as you like, and none of them is ever in the daily
# challenge. (family, Korean, English, drawing, turn)
from kit import *
OUT = []
def s(fam, ko, en, g, turn=0): OUT.append((fam, ko, en, g, turn))
CIRC = C(0, 0, 50)

s('plain', '동그라미', 'Circle', CIRC); s('plain', '반듯한 네모', 'Square', R(0, 0, 60, 60)); s('plain', '직사각형', 'Rectangle', R(0, 0, 92, 54), 9); s('plain', '정삼각형', 'Triangle', ngon(3))
s('plain', '두툼한 네모 도넛', 'Square Donut', frame(80, 80, 24, 24, 56, 56), 15); s('plain', '하트 비슷한 것', 'Heart, Sort of', U(C(-19, 0, 24), C(19, 0, 24), P((-40, 11), (40, 11), (0, 58))), 0)
s('plain', '여섯 뿔 별', 'Six-point Star', star(6, .58), 10); s('plain', '땅콩', 'Peanut', U(C(-24, 0, 24), C(24, 0, 24), R(-24, -15, 24, 15)), 28); s('plain', '모래 언덕', 'Low Dome', X(E(0, 0, 60, 40), R(-60, -40, 60, 0)), 0)
s('plain', 'H 모양', 'H Shape', U(R(0, 0, 20, 80), R(50, 0, 70, 80), R(0, 30, 70, 50)), 0); s('plain', '레몬', 'Lemon', X(C(0, -26, 50), C(0, 26, 50)), -25); s('plain', '굵은 고리', 'Thick Ring', ring(50, 28))
s('lopsided', '피자 조각', 'Plain Slice', X(C(0, 0, 90), P((0, 0), (90, -34), (90, 34))), 60); s('lopsided', '돛', 'Sail', P((0, 0), (62, 84), (0, 84)), 0); s('lopsided', '비뚤어진 네모', 'Crooked Square', P((0, 8), (70, 0), (92, 58), (12, 76)), 0)
s('lopsided', '깎인 연필', 'Pencil', P((0, 0), (74, 0), (100, 11), (74, 22), (0, 22)), -34); s('lopsided', '갈고리', 'Hook', U(A(30, 30, 24, 180, 380, 13, 'flat'), R(47, 30, 60, 98)), 0)
s('lopsided', '한쪽 귀 접힌 종이', 'Dog-eared Page', P((0, 0), (44, 0), (70, 26), (70, 94), (0, 94)), 7); s('lopsided', '기울어진 계단', 'Slanted Stairs', stairs([(20, 14), (20, 28), (20, 42), (20, 60)]), -12); s('lopsided', '무너진 탑', 'Fallen Tower', U(R(0, 60, 80, 84), R(8, 38, 60, 61), R(30, 14, 62, 39), R(52, -6, 74, 15)), 0)
s('star', '구멍 난 별', 'Star with a Hole', D(star(5, .55), C(12, -6, 11)), 4); s('star', '부러진 톱니', 'Broken Gear', D(gear(11, 38, 11, .5, 8), P((0, 0), (60, -50), (80, 10))), 0); s('star', '비대칭 폭죽', 'Lopsided Firework', star(9, .3, 50, -90, [1, .5, .8, .45, 1.05, .6, .4, .9, .5]), 0)
s('bite', '베어 문 도넛', 'Bitten Donut', D(ring(50, 17), bite(42, -18, 19)), 0); s('bite', '두 입 먹은 삼각형', 'Twice-bitten Triangle', D(ngon(3), bite(28, 12, 14), bite(-24, 20, 11)), 12); s('bite', '초승달 둘', 'Two Crescents', U(crescent(40, 34, 16), tr(rot(crescent(26, 22, 11), 180), 34, 24)), 0)
s('hole', '스위스 치즈', 'Swiss Cheese', cheese(41, 9, P((0, 40), (92, 0), (92, 62), (0, 62)), 4, 11), 0); s('hole', '몰린 구멍', 'Crowded Corner', D(R(0, 0, 80, 80), *[C(x, y, r) for x, y, r in ((62, 18, 11), (40, 14, 7), (64, 42, 8), (46, 34, 8), (26, 10, 4), (68, 62, 6), (50, 52, 5))]), -5)
s('hole', '액자 속 액자', 'Frame in a Frame', U(frame(100, 84, 9, 9, 91, 75), tr(frame(46, 38, 6, 6, 32, 32), 14, 30)), 0); s('hole', '고리 셋', 'Three Loops', U(tr(ring(26, 18), 0, 0), tr(ring(20, 13), 40, 8), tr(ring(14, 8), 68, -4)), 0)
s('spiral', '달팽이 길', 'Snail Trail', spiral(2.4, 6, 44, 6, 13, 140)); s('spiral', '각진 소용돌이', 'Boxy Spiral', sqspiral(8, 12, 8), 14)
s('comb', '포크레인 발톱', 'Digger Claw', comb([46, 40, 34, 22], 12, 9, 26), -14); s('comb', '이 빠진 울타리', 'Gappy Fence', U(R(0, 20, 100, 27), R(0, 54, 100, 61), *[R(x, y, x + 9, 76) for x, y in ((2, 0), (17, 6), (47, 2), (62, 8), (90, -4))]), 0); s('comb', '갈지자', 'Switchback', zigzag(5, 18, 46, 11, 3), -8)
s('letter', '글자 S', 'Letter S', W([(52, 14), (30, 2), (8, 14), (14, 34), (44, 46), (54, 64), (32, 80), (4, 68)], 14, 'flat'), 0); s('letter', '글자 「띵」', 'Korean 띵', U(T(((22, 4), (3, 4), (3, 28), (22, 28)), w=7), T(((48, 4), (29, 4), (29, 28), (48, 28)), w=7), R(58, -4, 66, 38), D(E(36, 60, 24, 17), E(36, 60, 15, 9))), 0); s('letter', '1과 2분의 1', 'One and a Half', U(R(0, 0, 14, 80), P((0, 0), (0, 18), (-14, 22), (-14, 10)), R(26, 48, 44, 54), T(((36, 8), (36, 40)), w=8), T(((36, 62), (52, 62), (52, 72), (36, 72), (36, 84), (56, 84)), w=6)), 0)
s('fractal', '들쭉날쭉 섬', 'Ragged Island', coast(77, .34, 8, 4), 0); s('fractal', '번진 물감', 'Paint Blot', splat(91, 9, 24), 0); s('fractal', '가지 많은 나무', 'Bushy Tree', tree(5, 28, .78, 10, -7), 0)
s('isles', '세 섬', 'Three Islands', U(blob(3, 9, .7, 0, 0, 34), blob(8, 8, .7, 62, 30, 22), blob(5, 8, .7, 24, 60, 13)), 0); s('isles', '새 발자국', 'Bird Tracks', U(*[tr(rot(U(L([(0, 0), (0, -24)], 5), L([(0, 0), (-15, -17)], 5), L([(0, 0), (15, -17)], 5), L([(0, 0), (0, 9)], 5)), a), x, y) for a, x, y in ((20, 0, 0), (32, 46, 6), (12, 28, 48), (40, 78, 46))]), 0); s('isles', '흩어진 네모', 'Scattered Squares', U(*[tr(rot(R(-r, -r, r, r), a), x, y) for x, y, r, a in ((0, 0, 19, 10), (46, -8, 11, 40), (72, 24, 15, 20), (30, 42, 8, 5), (6, 62, 12, 30), (58, 66, 6, 12))]), 0)
s('neck', '귀이개', 'Tiny Scoop', U(E(0, 0, 14, 10), L([(12, 3), (92, 24)], 5)), -30); s('neck', '실 두 개 달린 연', 'Two-tailed Kite', U(P((0, -34), (28, 0), (0, 44), (-28, 0)), W([(0, 42), (12, 60), (-4, 76), (8, 96)], 3), W([(-26, 0), (-44, 16), (-36, 36), (-52, 52)], 3)), 12)
# everyday things
s('thing', '우체통', 'Letterbox', D(U(RR(10, 0, 60, 74, 18), R(10, 30, 60, 74), R(26, 72, 44, 100), R(16, 96, 54, 104)), RR(20, 24, 50, 31, 2)), 0)
s('thing', '배터리', 'Battery', D(U(RR(0, 0, 86, 44, 6), RR(84, 13, 96, 31, 3)), P((42, 6), (26, 24), (39, 24), (34, 38), (54, 19), (41, 19), (50, 6))), -12)
s('thing', '물뿌리개', 'Watering Can', U(P((20, 30), (66, 30), (72, 84), (14, 84)), P((66, 62), (98, 22), (104, 26), (70, 76)), P((90, 18), (100, 12), (112, 28), (104, 34)), D(E(24, 42, 25, 27), E(24, 42, 17, 19))), 0)
s('thing', '외계인', 'Alien', D(U(S((50, 0), (84, 18), (84, 48), (62, 80), (50, 86), (38, 80), (16, 48), (16, 18)), sym(U(W([(30, 8), (20, -10), (14, -16)], 4), C(13, -17, 6)), 50)), E(33, 42, 9, 14, -28), E(67, 42, 9, 14, 28)), 0)
s('thing', '선글라스', 'Sunglasses', U(S((2, 6), (40, 4), (44, 20), (30, 36), (10, 32), (0, 18)), S((58, 4), (98, 6), (100, 18), (90, 32), (70, 36), (56, 20)), L([(40, 11), (60, 11)], 6)), 0)
s('thing', '새싹 화분', 'Potted Sprout', U(P((26, 60), (74, 60), (68, 100), (32, 100)), R(20, 52, 80, 62), W([(50, 54), (48, 34), (54, 18)], 5), S((52, 20), (30, 22), (12, 8), (22, -4), (44, 4)), S((53, 22), (66, 2), (92, -4), (96, 10), (76, 24))), 0)
# Colour and stuff where the family's own turn does not fit (shapeArt.ts)
SKIN = {'동그라미': 'stone/coral', '하트 비슷한 것': 'jelly/rose', '땅콩': 'bake/tan', '레몬': 'stone/yellow', '굵은 고리': 'jelly/pink', '피자 조각': 'cheese/amber', '깎인 연필': 'wood/amber', '모래 언덕': 'bake/amber',
        '베어 문 도넛': 'jelly/pink', '초승달 둘': 'stone/yellow', '스위스 치즈': 'cheese/yellow', '부러진 톱니': 'steel/steel', '비대칭 폭죽': 'neon/violet', '달팽이 길': 'jelly/lime', '이 빠진 울타리': 'wood/tan', '들쭉날쭉 섬': 'map/green',
        '번진 물감': 'jelly/coral', '가지 많은 나무': 'wood/brown', '세 섬': 'map/amber', '새 발자국': 'stone/tan', '귀이개': 'wood/tan', '실 두 개 달린 연': 'cloth/coral', '우체통': 'stone/red', '배터리': 'jelly/lime', '물뿌리개': 'steel/teal',
        '외계인': 'jelly/green/x', '선글라스': 'stone/black', '새싹 화분': 'leaf/green', '무너진 탑': 'marble/grey', '포크레인 발톱': 'steel/amber', '갈고리': 'candy/red'}
