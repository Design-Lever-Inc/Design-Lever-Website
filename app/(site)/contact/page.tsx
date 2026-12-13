import Link from "next/link";
import { SHOW_NETWORK } from "@/lib/hidden-pages";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { ArrowIcon } from "@/components/ArrowIcon";
import { ContactForm } from "@/components/ContactForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Contact", description: "We reply same-day, Lagos time." };

export default function PageContact() {
  return (
    <div className="pg-contact">
      <div style={{maxWidth:"1440px",margin:"0 auto",background:"#FDFBF0",overflowX:"clip"}}>
        {/* NAV */}
        <SiteNav active="none" />
        {/* HERO */}
        <div className="dl-page-hero-texture dl-page-hero-texture--motif dl-company-family-hero" style={{position:"relative",overflow:"hidden",padding:"96px 64px 90px"}}>
          <svg viewBox="0 0 600 600" width="620" height="620" fill="none" stroke="#44063B" style={{position:"absolute",top:"-90px",right:"-150px",opacity:".9",pointerEvents:"none"}}>
            <circle cx="300" cy="300" r="288" strokeWidth="1" strokeDasharray="4 8"></circle>
            <path d="M150 210h300v180H260l-70 70v-70h-40z" strokeWidth="1" strokeDasharray="4 8"></path>
            <line x1="190" y1="270" x2="410" y2="270" strokeWidth="1" strokeDasharray="4 8"></line>
            <line x1="190" y1="310" x2="360" y2="310" strokeWidth="1" strokeDasharray="4 8"></line>
          </svg>
          <div style={{position:"relative",maxWidth:"920px",zIndex:"1"}}>
            <span style={{font:"400 11px 'Spline Sans Mono',monospace",color:"#FF7D44",letterSpacing:".14em",textTransform:"uppercase"}}>CONTACT</span>
            <h1 style={{font:"400 96px/1.0 'Faculty Glyphic',serif",color:"#44063B",letterSpacing:"-.02em",margin:"44px 0 40px",textWrap:"balance"}}>Talk to us.</h1>
          </div>
        </div>
        {/* ROUTES */}
        <div style={{padding:"0 64px 90px"}}>
          <div style={{display:"grid",gridTemplateColumns:SHOW_NETWORK ? "repeat(4,1fr)" : "repeat(3,1fr)",gap:"24px"}}>
            <a className="dl-netcard" href="https://www.conectr.me/s/design-intelligence-call-dh" target="_blank" rel="noopener noreferrer" style={{display:"block",border:"1px solid rgba(68,6,59,.18)",padding:"30px 28px",textDecoration:"none",transition:"border-color .15s"}}>
              <div style={{font:"400 11px 'Spline Sans Mono',monospace",color:"#FF7D44",letterSpacing:".08em",marginBottom:"10px"}}>COMPANIES</div>
              <div style={{font:"400 24px 'Faculty Glyphic',serif",color:"#44063B",marginBottom:"16px"}}>Book a call</div>
              <span style={{display:"inline-flex",alignItems:"center",gap:"8px",font:"400 11px 'Spline Sans Mono',monospace",color:"#44063B",letterSpacing:".06em",textTransform:"uppercase",border:"1px solid rgba(68,6,59,.4)",padding:"9px 14px",whiteSpace:"nowrap"}}>Book <ArrowIcon /></span>
            </a>
            <Link className="dl-netcard" href="/academy#apply" style={{display:"block",border:"1px solid rgba(68,6,59,.18)",padding:"30px 28px",textDecoration:"none",transition:"border-color .15s"}}>
              <div style={{font:"400 11px 'Spline Sans Mono',monospace",color:"#FF7D44",letterSpacing:".08em",marginBottom:"10px"}}>ADMISSIONS</div>
              <div style={{font:"400 24px 'Faculty Glyphic',serif",color:"#44063B",marginBottom:"16px"}}>Admissions &amp; cohorts</div>
              <span style={{display:"inline-flex",alignItems:"center",gap:"8px",font:"400 11px 'Spline Sans Mono',monospace",color:"#44063B",letterSpacing:".06em",textTransform:"uppercase",border:"1px solid rgba(68,6,59,.4)",padding:"9px 14px",whiteSpace:"nowrap"}}>Apply <ArrowIcon /></span>
            </Link>
            {SHOW_NETWORK && (
            <Link className="dl-netcard" href="/talent-hub" style={{display:"block",border:"1px solid rgba(68,6,59,.18)",padding:"30px 28px",textDecoration:"none",transition:"border-color .15s"}}>
              <div style={{font:"400 11px 'Spline Sans Mono',monospace",color:"#FF7D44",letterSpacing:".08em",marginBottom:"10px"}}>TALENT</div>
              <div style={{font:"400 24px 'Faculty Glyphic',serif",color:"#44063B",marginBottom:"16px"}}>Find a design leader</div>
              <span style={{display:"inline-flex",alignItems:"center",gap:"8px",font:"400 11px 'Spline Sans Mono',monospace",color:"#44063B",letterSpacing:".06em",textTransform:"uppercase",border:"1px solid rgba(68,6,59,.4)",padding:"9px 14px",whiteSpace:"nowrap"}}>Brief the Hub <ArrowIcon /></span>
            </Link>
            )}
            <Link className="dl-netcard" href="/press" style={{display:"block",border:"1px solid rgba(68,6,59,.18)",padding:"30px 28px",textDecoration:"none",transition:"border-color .15s"}}>
              <div style={{font:"400 11px 'Spline Sans Mono',monospace",color:"#FF7D44",letterSpacing:".08em",marginBottom:"10px"}}>PRESS</div>
              <div style={{font:"400 24px 'Faculty Glyphic',serif",color:"#44063B",marginBottom:"16px"}}>Media enquiries</div>
              <span style={{display:"inline-flex",alignItems:"center",gap:"8px",font:"400 11px 'Spline Sans Mono',monospace",color:"#44063B",letterSpacing:".06em",textTransform:"uppercase",border:"1px solid rgba(68,6,59,.4)",padding:"9px 14px",whiteSpace:"nowrap"}}>Press kit <ArrowIcon /></span>
            </Link>
          </div>
        </div>
        {/* FORM */}
        <div id="form" style={{padding:"100px 64px",background:"#14191D"}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"64px",alignItems:"stretch"}}>
            <div style={{display:"flex",flexDirection:"column"}}>
              <span style={{font:"400 11px 'Spline Sans Mono',monospace",color:"#FF7D44",letterSpacing:".14em",textTransform:"uppercase"}}>Write to us</span>
              <h2 style={{font:"400 46px/1.1 'Faculty Glyphic',serif",color:"#FDFBF0",margin:"24px 0 22px",letterSpacing:"-.01em",maxWidth:"340px"}}>Everything else lands here.</h2>
              <div style={{font:"400 12px 'Spline Sans Mono',monospace",color:"rgba(253,251,240,.55)",letterSpacing:".04em",textTransform:"uppercase",marginTop:"auto"}}>
                Email: <a href="mailto:hello@designleverinc.com" style={{color:"inherit",textDecoration:"underline",textUnderlineOffset:"3px"}}>hello@designleverinc.com</a>
                <br />
                <br />
                Lagos · remote across Africa
              </div>
            </div>
            <div>
              <ContactForm />
            </div>
          </div>
        </div>
        {/* FOOTER */}
        <SiteFooter />
      </div>
    </div>
  );
}
