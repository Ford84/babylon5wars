# Cycle and interceptor source review

The Second Edition Rules Compendium, PDF p33, gives a four-turn firing
interval example. A shot on turn 5 can next fire on turn 9. If the system
is deactivated on turn 6 and repowered on turn 7, its next shot is turn 10.
cycle_reference.py reproduces these examples for generic multi-turn
intervals. It does not model special cooldowns, multiple shots per turn,
sustained fire, destruction or resource constraints.

PDF p73 distinguishes the Earth interceptor's passive energy web from its
active defensive fire. The passive web can affect shots that cannot be
actively intercepted. The page also describes a full deactivated turn when
changing interceptor mode and distinguishes heavy interceptor batteries.
It says the Centauri guardian array can protect friendly ships but does not
provide the Earth energy web. Detailed guardian geometry and interactions
still require source-specific review.

The original G'Quan diagrams remain insufficiently transcribed for exact
boundary and runtime mapping. Broader special effects and catalogue
authority remain open. R3 is not ready for full acceptance.
