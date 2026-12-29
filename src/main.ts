import * as Nixia from './index';
import test from './testmusic.mp3';
import testImage from './testimg.png';

const app = new Nixia.Application();

class MyActor extends Nixia.Actor {
    constructor() {
        super();

        this.transform.position = new Nixia.Vector2(
            20, 20
        );

        this.transform.scale = new Nixia.Vector2(
            150, 150
        );

        this.registerComponent(new Nixia.RenderComponent(
            this,
            Nixia.RenderBuffer_Type.Rectangle,
            Nixia.Transform.ZERO
        ));
    }

    override awake() {
        super.awake();

        const music = app.getAudioSystem().createSound(test);
        music.play();
    }

    override tick(dt: number) {
        super.tick(dt);

        const input = app.getInputSystem();
        const horizontal = input.getAxis("a", "d");
        const vertical = input.getAxis("w", "s");
        const speed = 0.15 * dt;

        this.transform.position.x += horizontal * speed;
        this.transform.position.y += vertical * speed;
    }
}

class ImageActor extends Nixia.Actor {
    constructor() {
        super();

        this.transform.position = new Nixia.Vector2(200, 20);
        this.transform.scale = new Nixia.Vector2(150, 150);

        this.registerComponent(new Nixia.RenderComponent(
            this,
            Nixia.RenderBuffer_Type.Image,
            Nixia.Transform.ZERO,
            { imageSource: testImage }
        ));

        this.registerComponent(new Nixia.PhysicsComponent(
            this,
            app.getCurrentLevel().physicsEngine,
            {
                shape: "circle",
                radius: 75
            }
        ));
    }
}

class MyFloor extends Nixia.Actor {
    constructor() {
        super();
        
        this.transform.position = new Nixia.Vector2(0, 400);
        this.transform.scale = new Nixia.Vector2(800, 50);

        this.registerComponent(new Nixia.RenderComponent(
            this,
            Nixia.RenderBuffer_Type.Rectangle,
            Nixia.Transform.ZERO
        ));

        this.registerComponent(new Nixia.PhysicsComponent(
            this,
            app.getCurrentLevel().physicsEngine,
            {
                shape: "rectangle",
                width: 800,
                height: 50,
                body: {
                    isStatic: true
                }
            }
        ));
    }
}

class MyLevel extends Nixia.Level {
    constructor() {
        super("MyLevel");
    }

    awake() {
        this.root.add(new MyActor());
        this.root.add(new ImageActor());
        this.root.add(new MyFloor());
    }
}

app.setDefaultLevel(new MyLevel());
app.getRenderer().loadTexture(testImage).catch(error => {
    console.error("Unable to preload the demo texture.", error);
});
app.start();