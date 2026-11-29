###########################################
# Suppress matplotlib user warnings
# Necessary for newer version of matplotlib
import warnings

#
# Display transparent PNGs in notebook output
from base64 import b64encode
from io import BytesIO

from IPython.display import display
###########################################

import matplotlib.pyplot as pl
from matplotlib.patheffects import withStroke
from matplotlib.text import Text
import numpy as np
import sklearn.model_selection as curves
from sklearn.tree import DecisionTreeRegressor
from sklearn.model_selection import ShuffleSplit, train_test_split

warnings.filterwarnings("ignore", category=UserWarning, module="matplotlib")


def show_plot(fig):
    """Display a transparent PNG with labels readable on light and dark backgrounds."""
    outline = [withStroke(linewidth=1.8, foreground="#344559")]
    for text in fig.findobj(match=Text):
        text.set_color("#f5f8fc")
        text.set_path_effects(outline)

    for ax in fig.axes:
        for spine in ax.spines.values():
            spine.set_color("#718297")
        ax.tick_params(color="#718297")
        legend = ax.get_legend()
        if legend:
            legend.get_frame().set_facecolor("none")
            legend.get_frame().set_edgecolor("#718297")

    with BytesIO() as image:
        fig.savefig(image, format="png", transparent=True, bbox_inches="tight")
        png = b64encode(image.getvalue()).decode("ascii")

    # Colab adds a white matte to native PNG outputs, including transparent PNGs.
    # An HTML image preserves the theme background. Keep PNG for other frontends.
    display({
        "text/plain": "Matplotlib figure",
        "text/html": f'<img src="data:image/png;base64,{png}" alt="Matplotlib figure" style="background:transparent;max-width:100%;height:auto">',
        "image/png": png,
    }, raw=True)
    pl.close(fig)


def model_learning(x, y):
    """ Calculates the performance of several models with varying sizes of training data.
        The learning and testing scores for each model are then plotted. """

    # Create 10 cross-validation sets for training and testing
    cv = ShuffleSplit(x.shape[0], test_size=0.2, random_state=0)

    # Generate the training set sizes increasing by 50
    train_sizes = np.rint(np.linspace(1, x.shape[0] * 0.8 - 1, 9)).astype(int)

    # Create the figure window
    fig = pl.figure(figsize=(10, 7))

    ax = None
    # Create three different models based on max_depth
    for k, depth in enumerate([1, 3, 6, 10]):
        # Create a Decision Tree at max_depth = depth
        reg1 = DecisionTreeRegressor(max_depth=depth)

        # Calculate the training and testing scores
        sizes, train_scores, test_scores = curves.learning_curve(reg1, x, y,
                                                                 cv=cv, train_sizes=train_sizes, scoring='r2')

        # Find the mean and standard deviation for smoothing
        train_std = np.std(train_scores, axis=1)
        train_mean = np.mean(train_scores, axis=1)
        test_std = np.std(test_scores, axis=1)
        test_mean = np.mean(test_scores, axis=1)

        # Subplot the learning curve 
        ax = fig.add_subplot(2, 2, k + 1)
        ax.plot(sizes, train_mean, 'o-', color='r', label='Training Score')
        ax.plot(sizes, test_mean, 'o-', color='g', label='Testing Score')
        ax.fill_between(sizes, train_mean - train_std,
                        train_mean + train_std, alpha=0.15, color='r')
        ax.fill_between(sizes, test_mean - test_std,
                        test_mean + test_std, alpha=0.15, color='g')

        # Labels
        ax.set_title('max_depth = %s' % depth)
        ax.set_xlabel('Number of Training Points')
        ax.set_ylabel('Score')
        ax.set_xlim([0, x.shape[0] * 0.8])
        ax.set_ylim([-0.05, 1.05])

    # Visual aesthetics
    ax.legend(bbox_to_anchor=(1.05, 2.05), loc='lower left', borderaxespad=0.)
    fig.suptitle('Decision Tree Learning Performances', fontsize=16, y=1.03)
    fig.tight_layout()
    show_plot(fig)


def model_complexity(x, y):
    """ Calculates the performance of the model as model complexity increases.
        The learning and testing errors rates are then plotted. """

    # Create 10 cross-validation sets for training and testing
    cv = ShuffleSplit(x.shape[0], test_size=0.2, random_state=0)

    # Vary the max_depth parameter from 1 to 10
    max_depth = np.arange(1, 11)

    # Calculate the training and testing scores
    train_scores, test_scores = curves.validation_curve(DecisionTreeRegressor(), x, y,
                                                        param_name="max_depth", param_range=max_depth, cv=cv,
                                                        scoring='r2')

    # Find the mean and standard deviation for smoothing
    train_mean = np.mean(train_scores, axis=1)
    train_std = np.std(train_scores, axis=1)
    test_mean = np.mean(test_scores, axis=1)
    test_std = np.std(test_scores, axis=1)

    # Plot the validation curve
    fig = pl.figure(figsize=(7, 5))
    pl.title('Decision Tree Complexity Performance')
    pl.plot(max_depth, train_mean, 'o-', color='r', label='Training Score')
    pl.plot(max_depth, test_mean, 'o-', color='g', label='Validation Score')
    pl.fill_between(max_depth, train_mean - train_std,
                    train_mean + train_std, alpha=0.15, color='r')
    pl.fill_between(max_depth, test_mean - test_std,
                    test_mean + test_std, alpha=0.15, color='g')

    # Visual aesthetics
    pl.legend(loc='lower right')
    pl.xlabel('Maximum Depth')
    pl.ylabel('Score')
    pl.ylim([-0.05, 1.05])
    show_plot(fig)


def predict_trials(x, y, fitter, data):
    """ Performs trials of fitting and predicting data. """

    # Store the predicted prices
    prices = []

    for k in range(10):
        # Split the data
        x_train, x_test, y_train, y_test = train_test_split(x, y,
                                                            test_size=0.2, random_state=k)

        # Fit the data
        reg = fitter(x_train, y_train)

        # Make a prediction
        predict = reg.predict([data[0]])[0]
        prices.append(predict)

        # Result
        print(f"Trial {k + 1}: ${pred:,.2f}")

    # Display price range
    print(f"\nRange in prices: ${max(prices) - min(prices):,.2f}")
