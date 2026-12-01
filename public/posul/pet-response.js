// Spring integration and tap timing adapted from PixelPets (MIT).
// Copyright (c) 2026 JOhnsonKC201. See THIRD_PARTY_NOTICES.txt.
// Rendering is deliberately separate: the spring selects connected pixel poses.
class PetResponse {
 constructor(){this.soft=0;this.velocity=0;this.affection=0;this.recent=0;this.down=false;this.age=0;this.travel=0;this.mode='idle';}
 start(){this.down=true;this.age=0;this.travel=0;this.recent=.22;}
 stroke(distance){if(!Number.isFinite(distance))return;this.travel+=distance;this.recent=2.0;this.affection=Math.min(1,this.affection+distance*.028);this.age=0;}
 release(){if(this.down&&this.age<.22&&this.travel<6){this.recent=1.2;this.affection=Math.min(1,this.affection+.25)}this.down=false;this.age=0;}
 reset(){this.soft=0;this.velocity=0;this.affection=0;this.recent=0;this.down=false;this.age=0;this.mode='idle';}
 tick(dt){dt=Math.max(0,Math.min(.05,dt||0));this.age+=this.down?dt:0;this.recent=Math.max(0,this.recent-dt);this.affection=Math.max(0,this.affection-dt*.12);
  const pressing=this.down&&this.age>.22,target=pressing?3:0;
  // Fixed substeps prevent a slow frame from exploding the spring.
  const steps=Math.max(1,Math.ceil(dt*120)),step=dt*60/steps;
  for(let i=0;i<steps;i++){const HK=pressing?.16:.14,HD=pressing?.6:.34;this.velocity+=((target-this.soft)*HK-this.velocity*HD)*step;this.soft+=this.velocity*step;}
  this.soft=Math.max(-.65,Math.min(3.3,this.soft));if(!pressing&&Math.abs(this.soft)<.015&&Math.abs(this.velocity)<.015)this.soft=this.velocity=0;
  this.mode=pressing?'press':this.recent>0?'pet':Math.abs(this.soft)>.05?'settle':'idle';
  return {mode:this.mode,affection:this.affection,pressure:Math.max(0,Math.min(3,Math.round(this.soft))),lid:pressing?2:this.recent>0?(this.affection>.25?2:1):0};
 }
 state(){return {mode:this.mode,pressure:this.soft,affection:this.affection,down:this.down};}
}
window.PetResponse=PetResponse;
