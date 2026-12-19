//! One LIF step. All arrays live in the worker's own linear memory.
#![no_std]

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { core::arch::wasm32::unreachable() }

// Pointer order matches rust-engine.mjs. The host allocates disjoint, aligned
// views once, validates the graph at decode time and never grows memory again.
#[repr(C)]
pub struct State {
    ptr: *const u32, to: *const u32, weights: *const u16, gain: *const f32,
    sign: *const i8, silent: *const u8, valence: *const u8, mask: *const f32,
    v: *mut f32, g: *mut f32, until: *mut i32, stamp: *mut i32,
    last: *mut i32, spikes: *mut u32, live: *mut u8, active: *mut u32,
    ring: *mut u32, count: *mut u32, decay: *const f64, current: *const f64,
    events: *mut u32, stats: *mut u32,
}

// SAFETY: n <= capacity. Each neuron can be live once, and can emit at most
// one spike per step. Only the first 300 events of a sample are exported.
#[no_mangle]
pub unsafe extern "C" fn step(
    s: &State, n: usize, capacity: usize, mut used: usize, now: i32,
    threshold: f64, inhibition: f64, masked: bool, scoring: bool,
) -> usize {
    let slot = (now & 1) as usize;
    let queue = s.ring.add(slot * capacity);
    let count = &mut *s.count.add(slot);
    for q in 0..*count as usize {
        let i = *queue.add(q) as usize;
        if i >= n { continue }
        let sign = *s.sign.add(i);
        if sign == 0 { continue }
        let mut scale = sign as f64 * 0.275;
        if i >= 9140 { scale *= 0.25 }
        if sign < 0 { scale *= inhibition }
        for j in *s.ptr.add(i) as usize..*s.ptr.add(i + 1) as usize {
            let b = *s.to.add(j) as usize;
            if b >= n { break }
            let g = &mut *s.g.add(b);
            if *s.live.add(b) == 0 {
                let t = now.wrapping_sub(*s.stamp.add(b)).min(500);
                if t > 0 {
                    let a = *s.decay.add(t as usize);
                    let d = *s.current.add(t as usize);
                    let v = &mut *s.v.add(b);
                    *v = (*v as f64 * a + *g as f64 * (a-d) / 3.0) as f32;
                    *g = (*g as f64 * d) as f32;
                }
                *s.live.add(b) = 1;
                *s.active.add(used) = b as u32;
                used += 1;
            }
            *g = (*g as f64 + scale * *s.weights.add(j) as f64 * *s.gain.add(j) as f64) as f32;
        }
    }
    *count = 0;
    let vm = *s.decay.add(1);
    let gm = *s.current.add(1);
    let drive = (vm - gm) / 3.0;
    let mut kept = 0;
    for q in 0..used {
        let i = *s.active.add(q) as usize;
        let v = &mut *s.v.add(i);
        let g = &mut *s.g.add(i);
        let silence = *s.silent.add(i) != 0;
        if !silence && now < *s.until.add(i) {
            *s.active.add(kept) = i as u32;
            kept += 1;
            continue;
        }
        let attenuation = if masked { *s.mask.add(i) as f64 } else { 0.0 };
        if silence || attenuation == 1.0 {
            *v = 0.0;
            *g = 0.0;
        } else {
            *v = (*v as f64 * vm + *g as f64 * drive * (1.0-attenuation)) as f32;
            *g = (*g as f64 * gm) as f32;
            if *v as f64 > threshold {
                *v = 0.0;
                *g = 0.0;
                *s.until.add(i) = now.wrapping_add(2);
                *queue.add(*count as usize) = i as u32;
                *count += 1;
                *s.spikes.add(i) += 1;
                *s.last.add(i) = now;
                let fired = *s.stats as usize;
                if fired < 300 {
                    *s.events.add(2*fired) = now as u32;
                    *s.events.add(2*fired+1) = i as u32;
                }
                *s.stats += 1;
                if scoring {
                    let side = *s.valence.add(i);
                    if side != 0 { *s.stats.add(side as usize) += 1 }
                }
            } else if *g as f64 <= threshold.min(4.0) {
                *s.stamp.add(i) = now.wrapping_add(1);
            } else {
                *s.active.add(kept) = i as u32;
                kept += 1;
                continue;
            }
        }
        *s.live.add(i) = 0;
    }
    kept
}
