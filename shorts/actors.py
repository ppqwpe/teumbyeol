from math import sin,cos,pi,exp,atan2,hypot
TAU=2*pi
def ease(t):
    t=min(1,max(0,t))
    return t*t*(3-2*t)
def pulse(t,c,w=.22):
    return exp(-((t-c)/w)**2)
def arc(t,a,b):
    return sin(pi*max(0,min(1,(t-a)/(b-a))))
def scene(i,t):
    shapes=[]
    role='resident'
    def orb(x,y,z,a,b,c,color,r=0,gloss=0,light=0):
        shapes.append([role,x,y,z,a,b,c,r,color,gloss,light])
    def line(x,y,X,Y,z,r,color):
        orb((x+X)/2,(y+Y)/2,z,hypot(X-x,Y-y)/2+r,r,r,color,atan2(Y-y,X-x))
    def loop(x,y,z,a,b,r,col):
        for n in range(24):
            q=n*TAU/24;Q=(n+1)*TAU/24
            line(x+cos(q)*a,y+sin(q)*b,x+cos(Q)*a,y+sin(Q)*b,z,r,col)
    def star(x,y,z,R,col):
        for a in (0,pi/2):
            orb(x,y,z,R*.39,R,R*.3,col,a,0,.55)
    body=['bbd67d','87cfab','bcbec4'][i]
    shade=['86ac5b','529e88','888da1'][i]
    gold=['ffbc71','ffe58f','ffd583'][i]
    accent=['ff9385','b0ed9a','ffdd90'][i]
    dark='30283d'
    drift=.036*sin(t*TAU/3)
    beat=ease((t-3.1)/1.2)-ease((t-8)/.95)
    turn=beat*(1 if i!=1 else -1)
    x=-.22*turn
    bounce=[.11*pulse(t,4.03),.46*arc(t,3.27,4.03),.17*arc(t,4.2,5.05)][i]
    Y=drift+bounce
    squint=max(pulse(t,1.34,.086),pulse(t,3.74,.09),pulse(t,7.65,.108))
    blink=max(.045,1-.99*squint)
    # Small weighted feet and belly.
    for s in (-1,1):
        orb(x+s*.43,-1.73+bounce,.19,.43,.22,.55,'e3a364' if i==2 else shade,-s*.1)
    orb(x,-1.04+Y,0,[.76,1.08,1][i],.9,.75,body)
    orb(x,-1.18+Y,.42,.59,.54,.39,['ebecb6','d4edbf','d8d6d7'][i])
    hy=.02+Y
    hx=x+.14*turn
    if i==0:
        # Two slim leaves, gently lagging filament tips, curled tail.
        for s in (-1,1):
            orb(hx+s*.89,hy+.77,-.1,.44,.75,.36,body,-s*.52)
            orb(hx+s*.95,hy+.87,.096,.23,.44,.22,'e8c296',-s*.52)
            prev=(hx+s*.69,hy+.84)
            for n in range(1,14):
                k=n/13
                pt=(hx+s*(.69+.78*k+.14*k*sin(t*TAU/3+s)),hy+.84+1.34*k-.35*k*k+.15*k*k*sin(t*TAU/3+s))
                line(*prev,*pt,-.14,.043,shade);prev=pt
            orb(*prev,-.13,.127,.127,.127,'e6ee99',0,1)
        for n in range(34):
            q=n/33*4.55-1.92
            orb(x+1.07+.52*cos(q),-1.06+.56*sin(q)+Y+.055*sin(t*TAU/3+q),-.38,.113,.129,.116,shade)
    elif i==1:
        for s in (-1,1):
            orb(x+s*.87,-1.41+Y,-.22,.54,.44,.58,shade,-s*.54)
            orb(hx+s*.75,hy+.63,.05,.65,.69,.64,body)
    else:
        for k in [-1,0,1]:
            orb(hx+k*.18,hy+1.17,.03,.115,.34-abs(k)*.08,.14,body,-.28*k+.23+.08*sin(t*TAU/3))
    W=[1.37,1.46,1.27][i]
    orb(hx,hy,.04,W,[1.13,1.01,1.22][i],.995,body)
    for s in (-1,1):
        ey=hy+[ -.12,.38,-.15 ][i]
        ex=hx+s*[.65,.77,.63][i]+.08*turn
        z=[.92,.86,.92][i]
        orb(ex,ey,z,.224,.081*blink,.073,dark,.045*s*beat)
        orb(hx+s*.86,hy-.37+.25*(i==1),.808,.16,.066,.05,'eeaaa1')
        A=.47*beat if s==1 else .11
        orb(x+s*.824,-.92+Y+A,.66,.25,.52,.27,body,-s*(.36+.72*A))
    if i==2:
        orb(hx+.08*turn,hy-.52,1.045,.53,.155,.27,'be7247')
        orb(hx+.08*turn,hy-.45+.03*beat,1.1,.57,.154,.31,'eaa162')
    else:
        orb(hx+.07*turn,hy-.23+.22*(i==1),1.036,.084,.043,.036,'b47477')
    for a in range(3):
        orb(hx+(-.45+.13*a),hy+.57+.082*a,.92-.045*a,.061,.104,.034,shade,-.48)
    # The key travels in depth from the paw to the little visitor.
    role='key'
    kx=x+1.16+.25*beat
    ky=-.76+Y+1.08*beat+.072*sin(t*TAU/1.5)
    q=.16*sin(t*TAU/3)-.48*beat
    def uv(a,b):return kx+a*cos(q)-b*sin(q),ky+a*sin(q)+b*cos(q)
    loop(kx,ky,1.38,.224,.224,.058,gold)
    line(*uv(0,-.21),*uv(0,-.8),1.38,.057,gold)
    for n in (0,1):line(*uv(0,-.78+n*.17),*uv(.16-n*.05,-.78+n*.17),1.38,.055,gold)
    if i==0:star(kx,ky,1.4,.14,'fff9c9')
    if i==1:orb(kx,ky,1.4,.084,.158,.066,'68ba7e',-.57)
    if i==2:
        orb(kx,ky,1.4,.134,.144,.07,'fff6b5')
        orb(kx+.051,ky+.038,1.458,.109,.115,.03,'ab83ae')
    role='visitor'
    # A little star knocks twice, ducks under a leaf, or takes the half-moon home.
    arrive=ease((t-2.4)/1.4)-ease((t-7.75)/1.18)
    sx=3.5-1.66*arrive-.19*(pulse(t,2.85)+pulse(t,3.2)) if i!=1 else -3.6+1.98*arrive
    sy=.94+.15*sin(t*TAU/1.5) if i==0 else (-1.36+.095*sin(t*TAU/1.5) if i==1 else 1.02+.04*beat+.12*sin(t*TAU/3))
    for j in range(5):
        a=TAU*j/5+.2*sin(t*TAU/3)
        orb(sx+.228*sin(a),sy+.228*cos(a),1.18,.143,.236,.155,'ffd686',-a)
    orb(sx,sy,1.205,.31,.31,.21,'ffe299')
    for s in (-1,1):orb(sx+s*.095,sy,1.43,.032,.053,.025,dark)
    if i==1:
        role='umbrella'
        ux=-.2-1.64*beat;uy=2.11-2.04*beat
        line(ux+.63,uy-1.14,ux,uy,.94,.047,'589d66')
        for s in (-1,1):orb(ux+.29*s,uy,1.03,.66,.235,.51,'73c583',s*.07)
        orb(ux,uy+.26,1.05,.057,.17,.07,'588f68',.4)
    if i==2:
        role='moon'
        # Both pieces start together, then one travels towards the window.
        for s in (-1,1):
            for n in range(81):
                yy=(n-40)/40
                radius=.58*(max(0,1-yy**2)**.5)
                ox=1.79*beat if s==1 else 0
                orb(ox+s*radius*.5,2.45+yy*.58-.48*beat*(s==1),.18,radius*.5+.009,.075,.085,'ffdf94',0,0,.85)
    # A short camera push for the answer. Keep the subtitle and sky fixed.
    scale=1+.063*(ease((t-4.55)/.44)-ease((t-7.65)/1.16))+.024*pulse(t,3.67,.17)
    for a in shapes:
        for n in range(1,7):a[n]*=scale
    return shapes
