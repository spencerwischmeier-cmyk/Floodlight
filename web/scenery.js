// Things that only decorate: ruins, trees and roadside clutter outside, life and wreckage inside. The simulation knows nothing of them.
function Scenery(C) {
  return {
    props(d, n) {},          // the simulation's own rocks, trees and wrecks: x z kind yaw scale alive, so that decoration can keep clear of them
    buildings(d, n) {},      // every frame: x z kind yaw hp fire hurt id, eight floats each
    event(t, x, z, v) {},    // game events, see state.blood; 4 = building kind v destroyed at x z, 16 = dawn
    reset() {},              // a new game
    shadows() {},            // draws into the shadow map, already bound and cleared
    draw(F) {},              // solid things, before the ground
    over(F) {}               // see-through things, after the ground; blending is on, depth writes are off
  };
}
