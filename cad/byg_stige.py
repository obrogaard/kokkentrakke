# Laver STEP-fil af koekkenstigen med standardmaalene (samme regler som geom.js).
# Kraever: pip install cadquery
import math, json
import cadquery as cq
from OCP.gp import gp_Pnt, gp_Dir, gp_Ax2
from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox

H, VINKEL, B, T = 2500, 72, 500, 400
S, D, N, TT = 32, 100, 9, 28
TG = 10                          # gods fra lomme til vangens kant
RV = 6                           # runding paa vangens lange kanter
TD = math.floor(((D - 2*TG - TT) / math.sin(math.radians(VINKEL)) + TT) * 2) / 2
RUN = H / math.tan(math.radians(VINKEL))
RISE = H / (N + 1)


def obox(corner, zdir, xdir, dx, dy, dz):
    ax = gp_Ax2(gp_Pnt(*corner), gp_Dir(*zdir), gp_Dir(*xdir))
    return cq.Solid(BRepPrimAPI_MakeBox(ax, dx, dy, dz).Shape())


def norm(v):
    l = math.sqrt(sum(a * a for a in v)); return [a / l for a in v]


def cross(a, b):
    return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


# --- vanger (raa) og deres indre flader ---
sider = []
for sx in (-1, 1):
    p0 = [sx * (B/2 - S/2), RUN, 0]
    p1 = [sx * (T/2 - S/2), 0, H]
    d = [p1[k] - p0[k] for k in range(3)]
    L = math.sqrt(sum(a*a for a in d)); u = [a / L for a in d]
    w = norm([1 - u[0]*u[0], -u[0]*u[1], -u[0]*u[2]])
    v = cross(u, w)
    corner = [p0[k] - u[k]*200 - w[k]*S/2 - v[k]*D/2 for k in range(3)]
    vange = obox(corner, u, w, S, D, L + 400)
    lange = [e for e in vange.Edges() if abs(abs(dot([e.tangentAt(0.5).x, e.tangentAt(0.5).y, e.tangentAt(0.5).z], u)) - 1) < 1e-6]
    vange = vange.fillet(RV, lange)
    vange = vange.intersect(cq.Solid.makeBox(4000, 4000, H, cq.Vector(-2000, -2000, 0)))
    # indre flade: punkt Q og normal n_ind (peger ind i vangen, vaek fra trinet)
    s_ind = -sx                    # indre side i lokal w-retning
    Q = [p0[k] + w[k] * s_ind * S/2 for k in range(3)]
    n_ind = [-a * s_ind for a in w]
    # klods udenfor indre flade (til at trimme trin)
    if sx < 0:
        c2 = [p0[k] + w[k]*(S/2 - 1000) - v[k]*1000 - u[k]*1000 for k in range(3)]
    else:
        c2 = [p0[k] + w[k]*(-S/2) - v[k]*1000 - u[k]*1000 for k in range(3)]
    trim = obox(c2, u, w, 1000, 2000, L + 2000)
    sider.append(dict(vange=vange, Q=Q, n=n_ind, trim=trim, p0=p0, u=u, v=v))

# --- trin: halvrunde, skaaret vinkelret, hele trinenden i en skraa lomme min. HUS mm dyb ---
HUS = 12                         # lommedybde min.
def stad(L, Hh, yc, zc, n=16):
    R, L2, o = Hh/2, max(0, L/2 - Hh/2), []
    for k in range(n+1):
        a = -math.pi/2 + k/n*math.pi; o.append((yc + L2 + R*math.cos(a), zc + R*math.sin(a)))
    for k in range(n+1):
        a = math.pi/2 + k/n*math.pi; o.append((yc - L2 + R*math.cos(a), zc + R*math.sin(a)))
    return o
def xf(sd, y, z):
    Q, n = sd["Q"], sd["n"]
    return Q[0] - (n[1]*(y - Q[1]) + n[2]*(z - Q[2])) / n[0]
trin, trin_raa = [], []
for i in range(1, N + 1):
    zc = i * RISE - TT / 2
    y = RUN * (1 - zc / H)
    pts = stad(TD, TT, y, zc)
    xL = min(xf(sider[0], py, pz) for py, pz in pts) - HUS
    xR = max(xf(sider[1], py, pz) for py, pz in pts) + HUS
    t = cq.Workplane(cq.Plane(origin=(xL, y, zc), xDir=(0, 1, 0), normal=(1, 0, 0))).slot2D(TD, TT).extrude(xR - xL).val()
    trin_raa.append(t)
    trin.append(t.clean())

for sd in sider:
    for t in trin:
        sd["vange"] = sd["vange"].cut(t)
vanger = [sd["vange"].clean() for sd in sider]

print("TD", TD, "trin vol", round(trin[0].Volume()), "vange vol", round(vanger[0].Volume()))

asm = cq.Assembly()
asm.add(vanger[0], name="Vange_venstre", color=cq.Color(0.55, 0.40, 0.25))
asm.add(vanger[1], name="Vange_hoejre", color=cq.Color(0.55, 0.40, 0.25))
for i, t in enumerate(trin, 1):
    asm.add(t, name=f"Trin_{i}", color=cq.Color(0.75, 0.60, 0.40))
asm.save("Koekkenstige_standard.step")
cq.exporters.export(cq.Compound.makeCompound(vanger + trin), "Koekkenstige.stl")

dele = []
for navn, s in [("v", x) for x in vanger] + [("t", x) for x in trin_raa]:
    vs, tris = s.tessellate(0.3, 0.3)
    dele.append([navn, [round(c, 1) for p in vs for c in (p.x, p.y, p.z)],
                 [i for tr in tris for i in tr]])
json.dump(dele, open("mesh.json", "w"), separators=(",", ":"))
print("mesh bytes", len(json.dumps(dele, separators=(",", ":"))))
