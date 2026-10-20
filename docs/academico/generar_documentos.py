from pathlib import Path
import re, math, shutil, html
from PIL import Image, ImageDraw, ImageFont
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    Image as RLImage, PageBreak, KeepTogether,
)
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT = Path(__file__).resolve().parent
FIG = ROOT / "figuras"
FIG.mkdir(exist_ok=True)
FONT = "C:/Windows/Fonts/arial.ttf"
BOLD = "C:/Windows/Fonts/arialbd.ttf"
font = lambda n=27: ImageFont.truetype(FONT, n)
bold = lambda n=28: ImageFont.truetype(BOLD, n)

def canvas(h=1100):
    im = Image.new("RGB", (1600, h), "white")
    return im, ImageDraw.Draw(im)

def text(d, xy, s, f=None, anchor="mm"):
    d.multiline_text(xy, s, font=f or font(), fill="#172c2a", anchor=anchor, align="center", spacing=8)

def box(d, rect, title, body="", ellipse=False):
    if ellipse:
        d.ellipse(rect, fill="#f0f7f6", outline="#334d49", width=3)
        text(d, ((rect[0]+rect[2])/2,(rect[1]+rect[3])/2), title)
    else:
        d.rectangle(rect, fill="#f5f8f8", outline="#334d49", width=3)
        text(d, ((rect[0]+rect[2])/2,rect[1]+32), title, bold())
        if body:
            d.line((rect[0],rect[1]+62,rect[2],rect[1]+62), fill="#334d49",width=2)
            text(d,((rect[0]+rect[2])/2,(rect[1]+64+rect[3])/2),body,font(25))

def line(d, pts, arrow=False, dashed=False, triangle=False, diamond=False):
    for a,b in zip(pts,pts[1:]):
        if dashed:
            length=math.dist(a,b)
            for t in range(0,int(length),18):
                end=min(t+10,length)
                d.line((a[0]+(b[0]-a[0])*t/length,a[1]+(b[1]-a[1])*t/length,
                        a[0]+(b[0]-a[0])*end/length,a[1]+(b[1]-a[1])*end/length),fill="#334d49",width=3)
        else: d.line((a,b),fill="#334d49",width=3)
    if arrow or triangle:
        a,b=pts[-2:]
        ang=math.atan2(b[1]-a[1],b[0]-a[0])
        p1=(b[0]-24*math.cos(ang-.45),b[1]-24*math.sin(ang-.45))
        p2=(b[0]-24*math.cos(ang+.45),b[1]-24*math.sin(ang+.45))
        if triangle: d.polygon([b,p1,p2],fill="white",outline="#334d49",width=3)
        else: d.line((p1,b,p2),fill="#334d49",width=3)
    if diamond:
        a,b=pts[:2]; ang=math.atan2(b[1]-a[1],b[0]-a[0])
        poly=[]
        for x,y in [(0,0),(15,-10),(30,0),(15,10)]:
            poly.append((a[0]+x*math.cos(ang)-y*math.sin(ang),a[1]+x*math.sin(ang)+y*math.cos(ang)))
        d.polygon(poly,fill="#334d49")

def actor(d,x,y,label):
    d.ellipse((x-20,y-70,x+20,y-30),outline="#334d49",width=3)
    d.line((x,y-30,x,y+40),fill="#334d49",width=3)
    d.line((x-35,y,x+35,y),fill="#334d49",width=3)
    d.line((x-35,y+90,x,y+40,x+35,y+90),fill="#334d49",width=3)
    text(d,(x,y+125),label,font(24))

im,d=canvas(1160)
d.rectangle((330,40,1260,1100),outline="#334d49",width=3)
text(d,(795,72),"AYNIK web",bold(30))
actor(d,145,235,"Creador")
actor(d,145,700,"Colaborador")
actor(d,1430,385,"Participante")
actor(d,1430,860,"Propietario\nde equipo")
items=[((390,120,780,240),"CU01 Crear y editar"),
       ((840,120,1210,240),"CU02 Publicar"),
       ((840,330,1210,450),"CU03 Responder"),
       ((840,550,1210,690),"CU04 Inscribirse\n[opcional]"),
       ((390,550,780,690),"CU05 Resultados"),
       ((840,800,1210,920),"CU06 Colaborar"),
       ((390,330,780,450),"CU07 Sortear\ny entregar"),
       ((390,800,780,920),"CU08 Confirmar\no reclamar")]
for r,t in items:box(d,r,t,ellipse=True)
for pts in [[(180,235),(390,180)],[(180,235),(300,100),(1020,100),(1020,120)],
            [(180,235),(390,390)],[(180,700),(390,620)],
            [(180,700),(280,700),(280,290),(440,290),(440,225)],
            [(180,235),(250,235),(250,620),(390,620)],
            [(1395,385),(1210,390)],[(1395,385),(1300,750),(800,750),(800,860),(780,860)],
            [(1395,860),(1210,860)]]:
    line(d,pts)
line(d,[(1025,550),(1025,450)],arrow=True,dashed=True)
text(d,(1120,498),"<<extend>>",font(23))
text(d,(795,1020),"CU04 exige cuenta verificada y consentimiento\nResultados públicos solo en muestras ficticias",font(24))
im.save(FIG/"casos.png")

im,d=canvas(1130)
box(d,(70,70,600,250),"User","id: UUID\nemail: String")
box(d,(930,70,1530,250),"Survey","id: UUID · title: String\nstatus: SurveyStatus · version: Int")
box(d,(930,490,1530,690),"Question","id: UUID · type: QuestionType\nrequired: Boolean · position: Int")
box(d,(70,490,600,690),"Response","id: UUID · submittedAt: DateTime\nrespondentId: UUID? · guestHash: String?")
box(d,(70,890,600,1080),"Answer","id: UUID · text: String?\nchoices: String[]")
line(d,[(600,150),(930,150)])
text(d,(653,120),"0..1",font(23));text(d,(870,120),"0..*",font(23));text(d,(765,185),"propietario",font(23))
line(d,[(1230,250),(1230,490)],diamond=True)
text(d,(1270,287),"1",font(23));text(d,(1285,450),"0..*",font(23))
line(d,[(930,220),(770,220),(770,530),(600,530)],diamond=True)
text(d,(900,260),"1",font(23));text(d,(652,567),"0..*",font(23))
line(d,[(335,250),(335,490)])
text(d,(380,290),"0..1",font(23));text(d,(380,450),"0..*",font(23))
line(d,[(335,690),(335,890)],diamond=True)
text(d,(380,730),"1",font(23));text(d,(380,850),"0..*",font(23))
line(d,[(1230,690),(1230,985),(600,985)])
text(d,(1280,730),"1",font(23));text(d,(660,950),"0..*",font(23))
text(d,(1075,800),"Datos del dominio\nMétodos en servicios",font(25))
im.save(FIG/"clases.png")

im,d=canvas(790)
box(d,(60,80,700,290),"encuestaA : Survey",'title = "Recursos de estudio"\nstatus = PUBLISHED')
box(d,(900,80,1540,290),"preguntaA : Question",'type = SATISFACTION\noptions = ["1", "2", "3", "4", "5"]')
box(d,(60,480,700,690),"respuestaA : Response","survey = encuestaA\nguestHash = identificador ficticio")
box(d,(900,480,1540,690),"contestacionA : Answer",'response = respuestaA\nquestion = preguntaA · choices = ["4"]')
line(d,[(700,180),(900,180)]);line(d,[(380,290),(380,480)])
line(d,[(700,580),(900,580)]);line(d,[(1220,290),(1220,480)])
for x,y,w,s in [(380,112,290,"encuestaA : Survey"),(1220,112,330,"preguntaA : Question"),
                (380,512,350,"respuestaA : Response"),(1220,512,360,"contestacionA : Answer")]:
    d.line((x-w/2,y+19,x+w/2,y+19),fill="#334d49",width=2)
im.save(FIG/"objetos.png")

im,d=canvas(1010)
box(d,(60,60,700,240),"SurveyController","create() · update() · publish() · close()")
box(d,(60,420,700,650),"SurveyService","create() · update() · transition()\nowned() · duplicate()")
box(d,(900,60,1540,240),"ResponseService","submit() · results()")
box(d,(900,420,1540,650),"PrismaService","onModuleDestroy()")
box(d,(900,820,1540,970),"PrismaClient","Acceso a PostgreSQL")
line(d,[(380,240),(380,420)],arrow=True,dashed=True)
line(d,[(700,535),(900,535)],arrow=True,dashed=True)
line(d,[(1220,240),(1220,420)],arrow=True,dashed=True)
line(d,[(1220,650),(1220,820)],triangle=True)
text(d,(380,330),"delega",font(25));text(d,(380,800),"Dependencias inyectadas\nRegistro en AppModule",font(27))
im.save(FIG/"servicios.png")

im,d=canvas(1060)
box(d,(420,40,1180,180),"Navegador","Formularios y resultados")
box(d,(420,300,1180,470),"Next.js · puerto 3000","Interfaz y rutas de servidor")
box(d,(420,600,1180,790),"NestJS · puerto 3001","Controladores → servicios → Prisma")
box(d,(50,920,730,1040),"PostgreSQL 17","Volumen persistente · puerto 55432")
box(d,(870,920,1550,1040),"Mailpit","Buzón local · puerto 8025")
line(d,[(800,180),(800,300)],arrow=True);text(d,(990,240),"HTTP local",font(23))
line(d,[(800,470),(800,600)],arrow=True);text(d,(1000,535),"API y sesión",font(23))
line(d,[(630,790),(630,850),(390,850),(390,920)],arrow=True)
line(d,[(970,790),(970,850),(1210,850),(1210,920)],arrow=True)
im.save(FIG/"arquitectura.png")

im,d=canvas(1120)
xs=[175,575,1010,1425]
for x,t in zip(xs,["Participante","Web y API","ResponseService","PostgreSQL"]):
    box(d,(x-145,35,x+145,120),t)
    line(d,[(x,120),(x,1050)],dashed=True)
msgs=[(0,1,210,"Enviar formulario"),(1,2,340,"submit con identidad"),(2,3,480,"Transacción y bloqueo"),
      (3,2,600,"Estado y cupo"),(2,3,750,"Guardar o revertir"),(3,2,860,"Confirmación o rechazo"),
      (2,1,950,"Resultado"),(1,0,1030,"Mensaje al usuario")]
for a,b,y,t in msgs:
    line(d,[(xs[a],y),(xs[b],y)],arrow=True)
    text(d,((xs[a]+xs[b])/2,y-26),t,font(22))
text(d,(1010,680),"Validar contenido,\nplazo y duplicados",font(22))
im.save(FIG/"secuencia.png")

im,d=canvas(960)
box(d,(40,50,770,900),"Editor de encuesta")
box(d,(830,50,1560,900),"Resultados")
for r,t,b in [((80,160,730,300),"Título y descripción","Objetivo · modo · límite"),
              ((80,350,730,540),"Pregunta 1","Formato · opciones · obligatoria"),
              ((80,590,730,730),"Biblioteca","Añadir · duplicar · ordenar"),
              ((870,160,1520,300),"Resumen","Participaciones · omisiones"),
              ((870,350,1520,540),"Pregunta y distribución","Barras · tabla de frecuencias"),
              ((870,590,1520,730),"Estadística","Media · mediana · dispersión")]: box(d,r,t,b)
text(d,(405,820),"Guardar     Vista previa",bold(28))
text(d,(1195,820),"CSV     Excel     PDF",bold(28))
im.save(FIG/"interfaces.png")
if not (FIG/"resultados.png").exists():
    shutil.copy2(ROOT.parent.parent/"backups/rewards-qa/estadistica-tablas.png",FIG/"resultados.png")

pdfmetrics.registerFont(TTFont("Arial",FONT))
pdfmetrics.registerFont(TTFont("ArialBold",BOLD))
pdfmetrics.registerFontFamily("Arial",normal="Arial",bold="ArialBold",italic="Arial",boldItalic="ArialBold")
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name="Body",fontName="Arial",fontSize=10.5,leading=15,spaceAfter=8,allowWidows=0,allowOrphans=0))
styles.add(ParagraphStyle(name="TitleA",fontName="ArialBold",fontSize=30,leading=36,spaceAfter=20,textColor=colors.black))
styles.add(ParagraphStyle(name="Chapter",fontName="ArialBold",fontSize=17,leading=22,spaceBefore=14,spaceAfter=12,keepWithNext=True,textColor=colors.black))
styles.add(ParagraphStyle(name="SubA",fontName="ArialBold",fontSize=12,leading=16,spaceBefore=10,spaceAfter=7,keepWithNext=True,textColor=colors.black))
styles.add(ParagraphStyle(name="CellA",fontName="Arial",fontSize=9,leading=12,spaceAfter=2))
styles.add(ParagraphStyle(name="CaptionA",fontName="Arial",fontSize=9,leading=12,spaceBefore=6,spaceAfter=12))
styles.add(ParagraphStyle(name="THead",fontName="ArialBold",fontSize=9,leading=12,textColor=colors.white))
W,H=A4
CONTENT=W-100
def para(s,style="Body"):
    return Paragraph(html.escape(s),styles[style])
def footer(c,doc):
    c.setFont("Arial",8)
    c.setFillColor(colors.HexColor("#555555"))
    c.drawString(50,28,"AYNIK · Análisis y diseño · 20 octubre 2026")
    c.drawRightString(W-50,28,str(doc.page))

def build(name):
    src=(ROOT/(name+".md")).read_text(encoding="utf-8-sig")
    lines=src.splitlines()
    story=[]; htmlparts=[]; i=0; started=False
    styles["Body"].fontSize=10.5 if name=="INFORME-AYNIK" else 10
    styles["Body"].leading=15 if name=="INFORME-AYNIK" else 14
    while i<len(lines):
        s=lines[i].strip()
        if not s:i+=1;continue
        if s.startswith("|"):
            rows=[]
            while i<len(lines) and lines[i].strip().startswith("|"):
                cells=[x.strip() for x in lines[i].strip().strip("|").split("|")]
                if not all(re.fullmatch(r":?-+:?",x or " ") for x in cells):rows.append(cells)
                i+=1
            n=len(rows[0])
            widths=[CONTENT*.24,CONTENT*.76] if n==2 else [CONTENT*.23,CONTENT*.32,CONTENT*.45]
            groups = [rows] if len(rows) < 19 else [[rows[0], *rows[1:13]], [rows[0], *rows[13:]]]
            for group in groups:
                t=Table([[para(c,"THead" if j==0 else "CellA") for c in row] for j,row in enumerate(group)],colWidths=widths,repeatRows=1,hAlign="LEFT")
                t.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,0),colors.HexColor("#34454b")),
                    ("ROWBACKGROUNDS",(0,1),(-1,-1),[colors.white,colors.HexColor("#f2f5f6")]),
                    ("GRID",(0,0),(-1,-1),.5,colors.HexColor("#d9d9d9")),
                    ("VALIGN",(0,0),(-1,-1),"MIDDLE"),
                    ("LEFTPADDING",(0,0),(-1,-1),7),("RIGHTPADDING",(0,0),(-1,-1),7),
                    ("TOPPADDING",(0,0),(-1,-1),7),("BOTTOMPADDING",(0,0),(-1,-1),7)]))
                story.extend([t,Spacer(1,12)])
            htmlparts.append("<table>"+"".join("<tr>"+"".join(f'<{"th" if j==0 else "td"}>{html.escape(c)}</{"th" if j==0 else "td"}>' for c in row)+"</tr>" for j,row in enumerate(rows))+"</table>")
            continue
        m=re.match(r"!\[(.*?)\]\((.*?)\)",s)
        if m:
            img=Image.open(ROOT/m[2]);iw,ih=img.size
            width=min(CONTENT, CONTENT*480/(CONTENT*ih/iw)) if CONTENT*ih/iw>480 else CONTENT
            story.append(KeepTogether([RLImage(str(ROOT/m[2]),width=width,height=width*ih/iw),para(m[1],"CaptionA")]))
            htmlparts.append(f'<figure><img src="{m[2]}" alt="{html.escape(m[1])}"><figcaption>{html.escape(m[1])}</figcaption></figure>')
        elif s.startswith("# "):
            story.extend([Spacer(1,65),para(s[2:],"TitleA")])
            htmlparts.append("<h1>"+html.escape(s[2:])+"</h1>")
        elif s.startswith("## "):
            title=s[3:]
            if title=="Resumen ejecutivo" or re.match(r"\d+ ",title):
                if not started:
                    story.append(PageBreak());started=True
                    if name=="INFORME-AYNIK":
                        story.append(para("Contenido","Chapter"))
                        for h in lines:
                            if h.startswith("## ") and re.match(r"\d+ ",h[3:]):
                                story.append(para(h[3:]))
                        story.append(PageBreak())
                elif name=="INFORME-AYNIK" and re.match(r"(3 |9 |11 )",title):
                    story.append(PageBreak())
            story.append(para(title,"Chapter"));htmlparts.append("<h2>"+html.escape(title)+"</h2>")
        elif s.startswith("### "):
            heading=para(s[4:],"SubA")
            j=i+1
            while j<len(lines) and not lines[j].strip():j+=1
            if j<len(lines) and lines[j].startswith("!["):
                m=re.match(r"!\[(.*?)\]\((.*?)\)",lines[j])
                img=Image.open(ROOT/m[2]);iw,ih=img.size
                width=min(CONTENT,440*iw/ih)
                story.append(KeepTogether([heading,RLImage(str(ROOT/m[2]),width=width,height=width*ih/iw),para(m[1],"CaptionA")]))
                htmlparts.append("<h3>"+html.escape(s[4:])+"</h3>"+f'<figure><img src="{m[2]}" alt="{html.escape(m[1])}"><figcaption>{html.escape(m[1])}</figcaption></figure>')
                i=j
            else:
                story.append(heading);htmlparts.append("<h3>"+html.escape(s[4:])+"</h3>")
        else:
            story.append(para(s));htmlparts.append("<p>"+html.escape(s)+"</p>")
        i+=1
    pdf=ROOT/(name+".pdf")
    doc=SimpleDocTemplate(str(pdf),pagesize=A4,rightMargin=50,leftMargin=50,topMargin=48,bottomMargin=48,title=lines[0].lstrip("# "),author="",pageCompression=1)
    doc.build(story,onFirstPage=footer,onLaterPages=footer)
    css="body{font-family:Arial,sans-serif;max-width:900px;margin:50px auto;line-height:1.55;color:#172c2a;padding:0 24px}h1,h2,h3{color:#000}h2{margin-top:2em}table{border-collapse:collapse;width:100%;font-size:.9em}td,th{border:1px solid #d9d9d9;padding:10px}th{background:#34454b;color:white}tr:nth-child(even){background:#f2f5f6}img{max-width:100%}figure{margin:25px 0}figcaption{font-size:.85em}@media print{h2{break-before:page}tr,figure{break-inside:avoid}body{margin:0}}"
    (ROOT/(name+".html")).write_text('<!doctype html><html lang="es"><meta charset="utf-8"><title>AYNIK</title><style>'+css+'</style><body>'+"\n".join(htmlparts)+"</body></html>",encoding="utf-8")
    print(pdf)

build("INFORME-AYNIK")
build("GUION-SUSTENTACION")
